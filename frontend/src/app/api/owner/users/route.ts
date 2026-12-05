import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getActiveSessionUser } from "@/lib/authorization";
import { getPool } from "@/lib/database";
import { readExcel, updateExcel } from "@/lib/excel";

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
      return {
      userId: row.id,
      username: row.username,
      fullName: row.display_name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      status: row.status,
      createdAt: row.created_at,
      roomNumber: registration?.["Room Number"] ?? "",
      roomFeatures: registration?.["Room Features"] ?? "",
      monthlyRent: registration?.["Monthly Rent"] ?? "",
      joiningStatus: registration?.Status ?? "Not submitted",
      paymentStatus: userPayments.length
        ? String(userPayments[userPayments.length - 1].Status ?? "Unpaid")
        : "Not recorded",
      complaintStatus: userComplaints.length
        ? userComplaints.some(record => !["resolved", "closed", "solved"].includes(String(record.Status).toLowerCase()))
          ? "Open"
          : "Resolved"
        : "None",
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
        "Room number": row.roomNumber,
        "Room features": row.roomFeatures,
        "Monthly rent": row.monthlyRent,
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
    return NextResponse.json({ error: "Could not load accounts. Check database setup." }, { status: 503 });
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

    if (type === "user" && typeof id === "string" && status === "inactive") {
      const result = await getPool().query(
        `UPDATE users SET status = 'inactive'
           WHERE id = $1 AND id <> $2
             AND role_id = 1 AND status <> 'inactive'
           RETURNING id`,
        [id, actor.id],
      );
      if (result.rowCount !== 1) {
        return NextResponse.json({ error: "Resident account was not found or is already inactive." }, { status: 404 });
      }
      await getPool().query(
        "INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id) VALUES ($1, $2, 'account_deactivated', 'user', $3)",
        [crypto.randomUUID(), actor.id, id],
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
