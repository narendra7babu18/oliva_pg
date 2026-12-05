import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/authorization";
import { getDatabaseErrorMessage } from "@/lib/database";
import { appendExcel, readExcel } from "@/lib/excel";

const categories = new Set([
  "Room Cleaning",
  "Water Problem",
  "Wi-Fi Problem",
  "Electricity Problem",
  "AC Problem",
  "Lift Problem",
  "Maintenance",
]);

export async function GET(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  let user;
  try {
    user = await getActiveSessionUser(token);
  } catch (error) {
    console.error("Complaint authorization failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
  if (!user || user.role !== "resident") {
    return NextResponse.json({ error: "Sign in to view or submit complaints." }, { status: 401 });
  }

  const complaints = readExcel("Complaints")
    .filter(record => record["Resident ID"] === user.id)
    .map(record => ({
      id: record["Complaint ID"],
      category: record.Category,
      description: record.Description,
      status: record.Status,
      createdAt: record.Timestamp,
    }));
  return NextResponse.json({ complaints }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  let user;
  try {
    user = await getActiveSessionUser(token);
  } catch (error) {
    console.error("Complaint authorization failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
  if (!user || user.role !== "resident") {
    return NextResponse.json({ error: "Sign in to view or submit complaints." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Submit valid complaint details." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Submit valid complaint details." }, { status: 400 });
  }
  const { category, description } = body as { category?: unknown; description?: unknown };
  if (typeof category !== "string" || !categories.has(category)
    || typeof description !== "string" || !description.trim() || description.length > 2000) {
    return NextResponse.json({ error: "Choose a valid category and enter a description (up to 2,000 characters)." }, { status: 400 });
  }
  const complaintId = `CMP-${Date.now().toString().slice(-8)}`;
  appendExcel("Complaints", {
    Timestamp: new Date().toISOString(),
    "Complaint ID": complaintId,
    "Resident ID": user.id,
    Resident: user.displayName,
    Category: category,
    Description: description.trim(),
    Status: "Open",
  });
  return NextResponse.json({ complaintId, status: "Open" }, { status: 201 });
}
