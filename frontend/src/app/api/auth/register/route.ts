import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { getDatabaseErrorMessage, getPool, isUniqueViolation } from "@/lib/database";
import { isValidDateNotAfterToday } from "@/lib/date-validation";
import { appendExcel } from "@/lib/excel";

const sharingOptions = ["1 Sharing", "2 Sharing", "3 Sharing"] as const;
const roomTypeOptions = ["AC", "Non-AC"] as const;
const phonePattern = /^[6-9]\d{9}$/;

export async function POST(request: NextRequest) {
  const body = await request.json();
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const aadhaarNumber = typeof body.aadhaarNumber === "string" ? body.aadhaarNumber : "";
  const roomNumber = typeof body.roomNumber === "string" ? body.roomNumber.trim() : "";
  const joiningDate = typeof body.joiningDate === "string" ? body.joiningDate : "";
  const aadhaarLast4 = aadhaarNumber.slice(-4);
  const sharing = sharingOptions.find(value => value === body.sharing);
  const roomType = roomTypeOptions.find(value => value === body.roomType);
  const monthlyRates = {
    "1 Sharing": { "Non-AC": 24000, AC: 25000 },
    "2 Sharing": { "Non-AC": 15000, AC: 16000 },
    "3 Sharing": { "Non-AC": 11500, AC: 12500 },
  } as const;
  if (!/^[a-z0-9._-]{3,32}$/.test(username) || fullName.length < 2 || fullName.length > 100) {
    return NextResponse.json({ error: "Enter a valid user ID and full name." }, { status: 400 });
  }
  if (password.length < 10 || password.length > 128) {
    return NextResponse.json({ error: "Password must be 10–128 characters." }, { status: 400 });
  }
  if (!phonePattern.test(phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !/^[2-9]\d{11}$/.test(aadhaarNumber)
    || !sharing || !roomType || !/^\d{1,20}$/.test(roomNumber)
    || !isValidDateNotAfterToday(joiningDate)) {
    return NextResponse.json({ error: "Complete every account and joining detail." }, { status: 400 });
  }

  let client: PoolClient | undefined;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('oliva-account-role-limits'))");
    const passwordHash = await bcrypt.hash(password, 12);
    const userId = crypto.randomUUID();
    await client.query(
      "INSERT INTO users (id, role_id, username, display_name, email, phone, password_hash) VALUES ($1, 1, $2, $3, $4, $5, $6)",
      [userId, username, fullName, email, phone, passwordHash],
    );
    await client.query(
      "INSERT INTO resident_profiles (id, user_id, full_name) VALUES ($1, $2, $3)",
      [crypto.randomUUID(), userId, fullName],
    );
    await client.query(
      "INSERT INTO audit_logs (id, action, entity_type, entity_id) VALUES ($1, 'resident_account_created', 'user', $2)",
      [crypto.randomUUID(), userId],
    );
    const applicationId = `OLV-${Date.now().toString().slice(-8)}`;
    appendExcel("Registrations", {
      Timestamp: new Date().toISOString(),
      "Application ID": applicationId,
      "Resident ID": userId,
      "Full Name": fullName,
      Phone: phone,
      Email: email,
      "Aadhaar Last 4": aadhaarLast4,
      Sharing: sharing,
      RoomType: roomType,
      "Room Number": roomNumber,
      "Monthly Rent": monthlyRates[sharing][roomType],
      "Joining Date": joiningDate,
      Status: "Under review",
    });
    await client.query("COMMIT");
    return NextResponse.json({ ok: true, username }, { status: 201 });
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: "That user ID, email address, or phone number is already in use." }, { status: 409 });
    }
    console.error("Resident registration failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  } finally {
    client?.release();
  }
}
