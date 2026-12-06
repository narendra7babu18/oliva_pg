import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import * as XLSX from "xlsx";
import { getActiveSessionUser } from "@/lib/authorization";
import { getDatabaseErrorMessage, getPool } from "@/lib/database";
import { getPaymentMonth } from "@/lib/payment-history";
import {
  appendExcel,
  ExcelResidentDeletionError,
  deleteExcelResidentRecords,
  readExcel,
  restoreExcelResidentDeletion,
  updateExcel,
} from "@/lib/excel";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  try {
    const user = await getActiveSessionUser(token);
    if (!user || !["owner", "supervisor"].includes(user.role)) {
      return NextResponse.json({ error: "Owner or supervisor access is required." }, { status: 403 });
    }
    const result = await getPool().query(
      `SELECT u.id, u.username, u.display_name, u.email, u.phone, u.status, u.created_at, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE r.name IN ('resident', 'supervisor', 'owner')
       ORDER BY r.name, u.display_name`,
    );
    const registrations = readExcel("Registrations");
    const payments = readExcel("Payments");
    const complaints = readExcel("Complaints").filter(record =>
      user.role === "owner" || String(record["Supervisor ID"] ?? "") === user.id,
    );
    const requests = readExcel("Supervisor Requests");
    const users = result.rows.map((row) => {
      const registration = registrations.find(record => record["Resident ID"] === row.id);
      const userPayments = payments.filter(record => record["Resident ID"] === row.id);
      const userComplaints = complaints.filter(record => record["Resident ID"] === row.id);
      const complaintStatuses = userComplaints.map(record => String(record.Status ?? "").toLowerCase());
      return {
      userId: row.id,
      username: row.username,
      fullName: row.display_name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      status: row.status,
      createdAt: row.created_at,
      aadhaarLast4: user.role === "owner"
        ? String(registration?.["Aadhaar Last 4"] ?? registration?.["ID Reference Last 4"] ?? "")
        : "",
      joiningDate: registration?.["Joining Date"] ?? "",
      roomNumber: registration?.["Room Number"] ?? "",
      roomFeatures: registration?.["Room Features"] ?? "",
      monthlyRent: registration?.["Monthly Rent"] ?? "",
      joiningStatus: registration?.Status ?? "Not submitted",
      paymentStatus: userPayments.length
        ? String(userPayments[userPayments.length - 1].Status ?? "Unpaid")
        : "Not recorded",
      complaintStatus: userComplaints.length
        ? complaintStatuses.some(status => !["resolved", "closed", "solved", "completed - pending owner"].includes(status))
          ? "Complaints"
          : complaintStatuses.some(status => status === "completed - pending owner")
            ? "Under review"
            : "Solved"
        : "No complaints",
      complaintCount: userComplaints.length,
    };
    });
    const complaintRows = complaints.map(record => ({
      "Complaint ID": record["Complaint ID"] ?? "",
      "Resident ID": record["Resident ID"] ?? "",
      Resident: record.Resident ?? "",
      Category: record.Category ?? "",
      Description: record.Description ?? "",
      Status: record.Status ?? "Open",
      "Supervisor ID": record["Supervisor ID"] ?? "",
      "Supervisor": record.Supervisor ?? "",
      Timestamp: record.Timestamp ?? "",
    }));
    const paymentRows = payments.map(record => {
      const resident = result.rows.find(row => row.id === record["Resident ID"]);
      return {
        "Payment ID": record["Payment ID"] ?? "",
        "Resident ID": record["Resident ID"] ?? "",
        Resident: resident?.display_name ?? record.Resident ?? "",
        "Login ID": resident?.username ?? "",
        "Billing Month": getPaymentMonth(record),
        Amount: record.Amount ?? "",
        Status: record.Status ?? "Unpaid",
        Timestamp: record.Timestamp ?? "",
      };
    });
    const requestRows = requests.map(record => ({
      "Request ID": record["Request ID"] ?? "",
      "Supervisor ID": record["Supervisor ID"] ?? "",
      Supervisor: record.Supervisor ?? "",
      Item: record.Item ?? "",
      Details: record.Details ?? "",
      Status: record.Status ?? "Pending",
      Timestamp: record.Timestamp ?? "",
    }));

    if (request.nextUrl.searchParams.get("format") === "xlsx") {
      if (user.role !== "owner") {
        return NextResponse.json({ error: "Owner access is required to export reports." }, { status: 403 });
      }
      const worksheet = XLSX.utils.json_to_sheet(users.map((row) => ({
        "User ID": row.userId,
        "Login ID": row.username,
        "Full name": row.fullName,
        Email: row.email ?? "",
        Phone: row.phone ?? "",
        Role: row.role,
        Status: row.status,
        "Aadhaar last 4": row.aadhaarLast4,
        "Room number": row.roomNumber,
        "Room features": row.roomFeatures,
        "Monthly rent": row.monthlyRent,
        "Account created": row.createdAt,
        "Joining date": row.joiningDate,
        "Joining status": row.joiningStatus,
        "Payment status": row.paymentStatus,
        "Complaint status": row.complaintStatus,
        "Complaint count": row.complaintCount,
        "Created at": row.createdAt,
      })));
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Accounts");
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(complaintRows), "Complaints");
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(paymentRows), "Payments");
      XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(requestRows), "Supervisor Requests");
      const file = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
      return new NextResponse(file, {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": 'attachment; filename="oliva-owner-report.xlsx"',
          "Cache-Control": "private, no-store",
        },
      });
    }

    return NextResponse.json({
      users,
      complaints: complaintRows,
      payments: user.role === "owner" ? paymentRows : [],
      requests: user.role === "owner" ? requestRows : [],
      role: user.role,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Owner account list failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  try {
    const actor = await getActiveSessionUser(token);
    if (!actor || !["owner", "supervisor"].includes(actor.role)) {
      return NextResponse.json({ error: "Owner or supervisor access is required." }, { status: 403 });
    }

    const body = await request.json();
    const { type, id, status } = body;
    if (actor.role === "supervisor") {
      if (type !== "complaint" || typeof id !== "string" || !["Completed - Pending Owner", "Incomplete"].includes(status)) {
        return NextResponse.json({ error: "Supervisors can only update their assigned work." }, { status: 403 });
      }
      const updated = updateExcel(
        "Complaints",
        record => String(record["Complaint ID"] ?? "") === id
          && String(record["Supervisor ID"] ?? "") === actor.id
          && !["Completed - Pending Owner", "Closed"].includes(String(record.Status ?? "")),
        record => ({ ...record, Status: status }),
      );
      if (updated !== 1) {
        return NextResponse.json({ error: "Assigned complaint was not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true });
    }

    if (type === "assignment") {
      if (typeof id !== "string" || typeof body.supervisorId !== "string") {
        return NextResponse.json({ error: "Choose a complaint and supervisor." }, { status: 400 });
      }
      let supervisorName = "";
      if (body.supervisorId) {
        const supervisor = await getPool().query(
          `SELECT u.display_name FROM users u
           JOIN roles r ON r.id = u.role_id
           WHERE u.id = $1 AND r.name = 'supervisor' AND u.status = 'active'`,
          [body.supervisorId],
        );
        if (supervisor.rowCount !== 1) {
          return NextResponse.json({ error: "Active supervisor was not found." }, { status: 404 });
        }
        supervisorName = supervisor.rows[0].display_name;
      }
      const updated = updateExcel(
        "Complaints",
        record => String(record["Complaint ID"] ?? "") === id,
        record => ({ ...record, "Supervisor ID": body.supervisorId, Supervisor: supervisorName }),
      );
      if (updated !== 1) {
        return NextResponse.json({ error: "Complaint was not found." }, { status: 404 });
      }
      return NextResponse.json({ ok: true });
    }

    if (type === "user" && typeof id === "string" && ["active", "hold", "inactive"].includes(status)) {
      const result = await getPool().query(
        `UPDATE users SET status = $3
           WHERE id = $1 AND id <> $2
             AND role_id = 1 AND status <> $3
           RETURNING id`,
        [id, actor.id, status],
      );
      if (result.rowCount !== 1) {
        return NextResponse.json({ error: "Resident account was not found or already has that status." }, { status: 404 });
      }
      const action = status === "inactive" ? "account_deactivated" : status === "hold" ? "account_held" : "account_reactivated";
      await getPool().query(
        "INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id) VALUES ($1, $2, $3, 'user', $4)",
        [crypto.randomUUID(), actor.id, action, id],
      );
      return NextResponse.json({ ok: true });
    }

    const sheets: Record<string, { sheet: string; key: string; statuses: string[] }> = {
      complaint: { sheet: "Complaints", key: "Complaint ID", statuses: ["Open", "In Progress", "Resolved", "Incomplete", "Closed"] },
      payment: { sheet: "Payments", key: "Payment ID", statuses: ["Paid", "Unpaid"] },
      request: { sheet: "Supervisor Requests", key: "Request ID", statuses: ["Pending", "Approved", "Completed", "Rejected"] },
    };
    const target = sheets[type];
    if (!target || typeof id !== "string" || !target.statuses.includes(status)) {
      return NextResponse.json({ error: "Choose a valid record and status." }, { status: 400 });
    }
    let ownerCloseRequiresCompletion = false;
    const updated = updateExcel(
      target.sheet,
      record => {
        const matchesId = String(record[target.key] ?? "") === id;
        if (type === "complaint" && status === "Closed" && matchesId
          && String(record.Status ?? "") !== "Completed - Pending Owner") {
          ownerCloseRequiresCompletion = true;
          return false;
        }
        return matchesId;
      },
      record => ({ ...record, Status: status }),
    );
    if (updated !== 1) {
      if (ownerCloseRequiresCompletion) {
        return NextResponse.json({ error: "Only work marked completed by a supervisor can be closed." }, { status: 409 });
      }
      return NextResponse.json({ error: "Record was not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Owner status update failed:", error);
    return NextResponse.json({ error: "Could not update the record." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  try {
    const owner = await getActiveSessionUser(token);
    if (owner?.role !== "owner") {
      return NextResponse.json({ error: "Owner access is required to record payments." }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Submit valid payment details." }, { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Submit valid payment details." }, { status: 400 });
    }

    const values = body as { residentId?: unknown; month?: unknown; amount?: unknown; status?: unknown };
    const residentId = typeof values.residentId === "string" ? values.residentId : "";
    const month = typeof values.month === "string" ? values.month : "";
    const amount = typeof values.amount === "number" ? values.amount : Number(values.amount);
    const status = values.status === "Paid" || values.status === "Unpaid" ? values.status : "";
    if (!residentId || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)
      || !Number.isFinite(amount) || amount <= 0 || amount > 10000000 || !status) {
      return NextResponse.json({ error: "Choose a resident, month, valid amount, and payment status." }, { status: 400 });
    }

    const resident = await getPool().query(
      `SELECT u.display_name FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1 AND r.name = 'resident' AND u.status = 'active'`,
      [residentId],
    );
    if (resident.rowCount !== 1) {
      return NextResponse.json({ error: "Active resident account was not found." }, { status: 404 });
    }
    if (readExcel("Payments").some(record =>
      String(record["Resident ID"] ?? "") === residentId && getPaymentMonth(record) === month,
    )) {
      return NextResponse.json({ error: "A payment record already exists for that resident and month." }, { status: 409 });
    }

    const paymentId = `PAY-${crypto.randomUUID()}`;
    appendExcel("Payments", {
      Timestamp: new Date().toISOString(),
      "Payment ID": paymentId,
      "Resident ID": residentId,
      Resident: resident.rows[0].display_name,
      "Billing Month": month,
      Amount: amount,
      Status: status,
    });
    return NextResponse.json({ paymentId, status }, { status: 201 });
  } catch (error) {
    console.error("Owner payment creation failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  let owner;
  try {
    owner = await getActiveSessionUser(token);
  } catch (error) {
    console.error("Resident deletion authorization failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
  if (owner?.role !== "owner") {
    return NextResponse.json({ error: "Owner access is required to permanently delete residents." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Submit a valid resident account ID." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Submit a valid resident account ID." }, { status: 400 });
  }
  const values = body as { userId?: unknown };
  const residentId = typeof values.userId === "string" ? values.userId : "";
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(residentId)) {
    return NextResponse.json({ error: "Submit a valid resident account ID." }, { status: 400 });
  }

  let client: PoolClient | undefined;
  let transactionStarted = false;
  let workbookBackup: ReturnType<typeof deleteExcelResidentRecords>["backup"] = null;
  let rollbackFailed = false;
  let workbookRestoreFailed = false;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");
    transactionStarted = true;

    const resident = await client.query(
      `SELECT u.id
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1 AND r.name = 'resident'
       FOR UPDATE OF u`,
      [residentId],
    );
    if (resident.rowCount !== 1) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return NextResponse.json({ error: "Resident account was not found." }, { status: 404 });
    }

    const workbookDeletion = deleteExcelResidentRecords(residentId);
    workbookBackup = workbookDeletion.backup;

    await client.query(
      `UPDATE beds b SET available = TRUE
       WHERE b.id IN (
         SELECT ja.bed_id FROM joining_applications ja
         WHERE ja.resident_id = $1 AND ja.bed_id IS NOT NULL
       )
       AND NOT EXISTS (
         SELECT 1 FROM joining_applications other
         WHERE other.bed_id = b.id AND other.resident_id <> $1
       )`,
      [residentId],
    );
    const joiningApplications = await client.query(
      "DELETE FROM joining_applications WHERE resident_id = $1",
      [residentId],
    );
    const complaints = await client.query(
      "DELETE FROM complaints WHERE resident_id = $1",
      [residentId],
    );
    const payments = await client.query(
      "DELETE FROM payments WHERE resident_id = $1",
      [residentId],
    );
    await client.query(
      "UPDATE payments SET verified_by = NULL WHERE verified_by = $1",
      [residentId],
    );
    await client.query(
      "DELETE FROM audit_logs WHERE actor_id = $1 OR (entity_type = 'user' AND entity_id = $1::text)",
      [residentId],
    );
    await client.query("DELETE FROM account_recovery_codes WHERE user_id = $1", [residentId]);
    await client.query("DELETE FROM resident_profiles WHERE user_id = $1", [residentId]);
    const deletedUser = await client.query(
      `DELETE FROM users u USING roles r
       WHERE u.id = $1 AND u.role_id = r.id AND r.name = 'resident'
       RETURNING u.id`,
      [residentId],
    );
    if (deletedUser.rowCount !== 1) {
      throw new Error("Resident account could not be deleted.");
    }

    await client.query("COMMIT");
    transactionStarted = false;
    return NextResponse.json({
      ok: true,
      deleted: {
        joiningApplications: joiningApplications.rowCount ?? 0,
        complaints: complaints.rowCount ?? 0,
        payments: payments.rowCount ?? 0,
        workbook: workbookDeletion.deletedBySheet,
      },
    });
  } catch (error) {
    console.error("Permanent resident deletion failed:", error);
    if (error instanceof ExcelResidentDeletionError && error.restoreFailed) {
      workbookRestoreFailed = true;
    }
    let errorCode = "";
    if (typeof error === "object" && error !== null && "code" in error && typeof error.code === "string") {
      errorCode = error.code;
    }
    if (transactionStarted && client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        rollbackFailed = true;
        console.error("Resident deletion rollback failed:", rollbackError);
      }
    }
    if (workbookBackup) {
      try {
        restoreExcelResidentDeletion(workbookBackup);
      } catch (restoreError) {
        workbookRestoreFailed = true;
        console.error("Resident workbook rollback failed:", restoreError);
      }
    }
    let message = "Could not delete the resident and associated records; check server logs before retrying.";
    if (workbookRestoreFailed || rollbackFailed) {
      message = "Deletion may be partially completed across the database and workbook. Stop further changes and contact an administrator immediately.";
    } else if (errorCode === "23503") {
      message = "A related database record still references this resident. Deletion was rolled back; contact an administrator.";
    } else if (["42P01", "42703", "42883"].includes(errorCode)) {
      message = "The database schema is missing or incompatible with permanent deletion. Apply the latest schema updates and retry.";
    } else if (errorCode === "42501") {
      message = "The database account does not have permission to delete these records.";
    } else if (
      errorCode === "28P01"
      || errorCode === "28000"
      || ["ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "ETIMEDOUT"].includes(errorCode)
      || (error instanceof Error && error.message === "DATABASE_URL is not configured")
    ) {
      message = getDatabaseErrorMessage(error);
    } else if (["EACCES", "EPERM", "EROFS", "ENOSPC"].includes(errorCode)) {
      message = "The server could not update the resident records workbook. Check its storage permissions and available space.";
    }
    return NextResponse.json({ error: message }, { status: 503 });
  } finally {
    client?.release();
  }
}
