import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { createSessionToken, sessionCookie } from "@/auth";
import { getPool, isUniqueViolation } from "@/lib/database";
import { appendExcel } from "@/lib/excel";

const sharingOptions = ["1 Sharing", "2 Sharing", "3 Sharing"] as const;
const roomTypeOptions = ["AC", "Non-AC"] as const;
const phonePattern = /^\+?[0-9][0-9\s()-]{6,18}[0-9]$/;

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const aadhaarLast4 = typeof body.aadhaarLast4 === "string" ? body.aadhaarLast4 : "";
  const profilePhoto = typeof body.profilePhoto === "string" ? body.profilePhoto : "";
  const roomNumber = typeof body.roomNumber === "string" ? body.roomNumber.trim() : "";
  const joiningDate = typeof body.joiningDate === "string" ? body.joiningDate : "";
  const roomFeatures = typeof body.roomFeatures === "string" ? body.roomFeatures.trim() : "";
  const sharing = sharingOptions.find(value => value === body.sharing);
  const roomType = roomTypeOptions.find(value => value === body.roomType);
  const photoMatch = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(profilePhoto);
  const photoBytes = photoMatch ? Buffer.from(photoMatch[1], "base64") : null;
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
    || !/^\d{4}$/.test(aadhaarLast4) || body.photoConsent !== true
    || !photoBytes || photoBytes.length < 4 || photoBytes.length > 900_000
    || !photoMatch || photoBytes.toString("base64") !== photoMatch[1]
    || photoBytes[0] !== 0xff || photoBytes[1] !== 0xd8 || photoBytes[2] !== 0xff
    || photoBytes[photoBytes.length - 2] !== 0xff || photoBytes[photoBytes.length - 1] !== 0xd9
    || !sharing || !roomType || !roomNumber || roomNumber.length > 20
    || !roomFeatures || roomFeatures.length > 300
    || !isValidDate(joiningDate)) {
    return NextResponse.json({ error: "Complete every account and joining detail, including a live profile photo." }, { status: 400 });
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
      "INSERT INTO resident_profiles (id, user_id, full_name, photo_url) VALUES ($1, $2, $3, $4)",
      [crypto.randomUUID(), userId, fullName, profilePhoto],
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
      "Profile Photo Consent": true,
      "Profile Photo Consent Timestamp": new Date().toISOString(),
      Sharing: sharing,
      RoomType: roomType,
      "Room Number": roomNumber,
      "Room Features": roomFeatures,
      "Monthly Rent": monthlyRates[sharing][roomType],
      "Joining Date": joiningDate,
      Status: "Under review",
    });
    const token = await createSessionToken({
      id: userId,
      username,
      displayName: fullName,
      role: "resident",
    });
    await client.query("COMMIT");
    const response = NextResponse.json({ ok: true, username, role: "resident" }, { status: 201 });
    response.cookies.set(sessionCookie.name, token, sessionCookie.options);
    return response;
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: "That user ID, email address, or phone number is already in use." }, { status: 409 });
    }
    console.error("Resident registration failed:", error);
    return NextResponse.json({ error: "Could not create account. Check database setup." }, { status: 503 });
  } finally {
    client?.release();
  }
}
