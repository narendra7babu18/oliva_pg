import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/authorization";
import { getDatabaseErrorMessage } from "@/lib/database";
import { getPaymentMonth } from "@/lib/payment-history";
import { readExcel } from "@/lib/excel";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  let user;
  try {
    user = await getActiveSessionUser(token);
  } catch (error) {
    console.error("Payment history authorization failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
  if (!user || user.role !== "resident") {
    return NextResponse.json({ error: "Resident access is required to view payment history." }, { status: 403 });
  }

  try {
    const records = readExcel("Payments")
      .filter(record => String(record["Resident ID"] ?? "") === user.id)
      .map((record, index) => ({
        id: String(record["Payment ID"] ?? `payment-${index}`),
        amount: Number(record.Amount ?? 0),
        status: String(record.Status ?? "Unpaid"),
        month: getPaymentMonth(record),
        recordedAt: String(record.Timestamp ?? ""),
      }));
    const paidMonths = new Set(
      records
        .filter(record => record.status.toLowerCase() === "paid" && record.month)
        .map(record => record.month),
    );
    return NextResponse.json(
      { payments: records, paidMonths: paidMonths.size },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Payment history retrieval failed:", error);
    return NextResponse.json({ error: "Could not load payment history." }, { status: 503 });
  }
}
