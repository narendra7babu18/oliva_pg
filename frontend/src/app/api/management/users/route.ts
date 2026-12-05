import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { getActiveSessionUser } from "@/lib/authorization";
import { getPool, isAccountLimitViolation, isUniqueViolation } from "@/lib/database";

export async function POST(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  let actor;
  try {
    actor = await getActiveSessionUser(token);
  } catch (error) {
    console.error("Management account authorization failed:", error);
    return NextResponse.json({ error: "Authentication database is unavailable." }, { status: 503 });
  }
  if (!actor || !["owner", "supervisor"].includes(actor.role)) {
    return NextResponse.json({ error: "Owner or supervisor access is required." }, { status: 403 });
  }

  const body = await request.json();
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const role = body.role;
  if (!["resident", "supervisor", "owner"].includes(role)
    || (actor.role === "supervisor" && role !== "resident")) {
    return NextResponse.json({ error: "You cannot create an account with that role." }, { status: 403 });
  }
  if (!/^[a-z0-9._-]{3,32}$/.test(username) || fullName.length < 2 || fullName.length > 100
    || password.length < 10 || password.length > 128) {
    return NextResponse.json({ error: "Enter a valid name, user ID, and password of at least 10 characters." }, { status: 400 });
  }

  let client: PoolClient | undefined;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('oliva-account-role-limits'))");
    const roleId = role === "owner" ? 3 : role === "supervisor" ? 2 : 1;
    const userId = crypto.randomUUID();
    await client.query(
      "INSERT INTO users (id, role_id, username, display_name, password_hash) VALUES ($1, $2, $3, $4, $5)",
      [userId, roleId, username, fullName, await bcrypt.hash(password, 12)],
    );
    if (role === "resident") {
      await client.query(
        "INSERT INTO resident_profiles (id, user_id, full_name) VALUES ($1, $2, $3)",
        [crypto.randomUUID(), userId, fullName],
      );
    }
    await client.query(
      "INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata) VALUES ($1, $2, 'account_created', 'user', $3, $4)",
      [crypto.randomUUID(), actor.id, userId, JSON.stringify({ role })],
    );
    await client.query("COMMIT");
    return NextResponse.json({ ok: true, username, role }, { status: 201 });
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: "That user ID is already taken or the role limit was reached." }, { status: 409 });
    }
    if (isAccountLimitViolation(error)) {
      return NextResponse.json({ error: "The active account limit for this role has been reached." }, { status: 409 });
    }
    console.error("Management account creation failed:", error);
    return NextResponse.json({ error: "Could not create account. Check database setup." }, { status: 503 });
  } finally {
    client?.release();
  }
}
