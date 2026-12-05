import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/authorization";
import { appendExcel } from "@/lib/excel";

export async function POST(request: NextRequest) {
  try {
    const user = await getActiveSessionUser(request.cookies.get("oliva_session")?.value);
    if (user?.role !== "supervisor") {
      return NextResponse.json({ error: "Supervisor access is required." }, { status: 403 });
    }

    const body = await request.json();
    const item = typeof body.item === "string" ? body.item.trim() : "";
    const details = typeof body.details === "string" ? body.details.trim() : "";
    if (!item || item.length > 100 || !details || details.length > 1000) {
      return NextResponse.json({ error: "Enter an item and details (up to 1,000 characters)." }, { status: 400 });
    }

    const requestId = `REQ-${crypto.randomUUID()}`;
    appendExcel("Supervisor Requests", {
      Timestamp: new Date().toISOString(),
      "Request ID": requestId,
      "Supervisor ID": user.id,
      Supervisor: user.displayName,
      Item: item,
      Details: details,
      Status: "Pending",
    });
    return NextResponse.json({ requestId, status: "Pending" }, { status: 201 });
  } catch (error) {
    console.error("Supervisor request submission failed:", error);
    return NextResponse.json({ error: "Could not submit the request." }, { status: 503 });
  }
}
