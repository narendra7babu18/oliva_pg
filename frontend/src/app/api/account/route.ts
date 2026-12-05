import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { createSessionToken, sessionCookie } from "@/auth";
import { getActiveSessionUser } from "@/lib/authorization";
import { getDatabaseErrorMessage, getPool, isUniqueViolation } from "@/lib/database";

async function getAccount(request: NextRequest) {
  return getActiveSessionUser(request.cookies.get(sessionCookie.name)?.value);
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAccount(request);
    if (!user) return NextResponse.json({ error: "Sign in to access your account." }, { status: 401 });
    return NextResponse.json(
      { username: user.username, displayName: user.displayName, role: user.role },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Account retrieval failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
}

export async function PATCH(request: NextRequest) {
  let user;
  try {
    user = await getAccount(request);
  } catch (error) {
    console.error("Account authorization failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
  if (!user) return NextResponse.json({ error: "Sign in to update your account." }, { status: 401 });

  const body = await request.json();
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  if (!currentPassword || !/^[a-z0-9._-]{3,32}$/.test(username)
    || displayName.length < 2 || displayName.length > 100
    || (newPassword && (newPassword.length < 10 || newPassword.length > 128))) {
    return NextResponse.json(
      { error: "Enter a valid user ID and name; a new password must be 10–128 characters." },
      { status: 400 },
    );
  }

  let client: PoolClient | undefined;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");
    const account = await client.query(
      "SELECT password_hash FROM users WHERE id = $1 AND status = 'active' FOR UPDATE",
      [user.id],
    );
    if (!account.rows[0] || !await bcrypt.compare(currentPassword, account.rows[0].password_hash)) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
    }

    const passwordHash = newPassword ? await bcrypt.hash(newPassword, 12) : account.rows[0].password_hash;
    await client.query(
      `UPDATE users SET username = $1, display_name = $2, password_hash = $3,
       password_changed_at = CASE WHEN $5 THEN NOW() ELSE password_changed_at END
       WHERE id = $4`,
      [username, displayName, passwordHash, user.id, Boolean(newPassword)],
    );
    if (newPassword) {
      await client.query("DELETE FROM account_recovery_codes WHERE user_id = $1", [user.id]);
    }
    if (user.role === "resident") {
      await client.query("UPDATE resident_profiles SET full_name = $1 WHERE user_id = $2", [displayName, user.id]);
    }
    await client.query(
      "INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata) VALUES ($1, $2, 'account_updated', 'user', $3, $4)",
      [crypto.randomUUID(), user.id, user.id, JSON.stringify({ usernameChanged: username !== user.username, passwordChanged: Boolean(newPassword) })],
    );
    await client.query("COMMIT");

    const token = await createSessionToken({ ...user, username, displayName });
    const response = NextResponse.json({ ok: true, username, displayName });
    response.cookies.set(sessionCookie.name, token, sessionCookie.options);
    return response;
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: "That user ID is already in use." }, { status: 409 });
    }
    console.error("Account update failed:", error);
    return NextResponse.json({ error: "Could not update your account." }, { status: 503 });
  } finally {
    client?.release();
  }
}

export async function POST(request: NextRequest) {
  let user;
  try {
    user = await getAccount(request);
  } catch (error) {
    console.error("Recovery-code authorization failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
  if (!user) return NextResponse.json({ error: "Sign in to create a recovery code." }, { status: 401 });

  const body = await request.json();
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  if (!currentPassword) {
    return NextResponse.json({ error: "Enter your current password to create a recovery code." }, { status: 400 });
  }

  let client: PoolClient | undefined;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");
    const account = await client.query(
      "SELECT password_hash FROM users WHERE id = $1 AND status = 'active' FOR UPDATE",
      [user.id],
    );
    if (!account.rows[0] || !await bcrypt.compare(currentPassword, account.rows[0].password_hash)) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
    }

    const recoveryCode = crypto.randomBytes(32).toString("hex");
    const codeHash = crypto.createHash("sha256").update(recoveryCode).digest("hex");
    await client.query(
      `INSERT INTO account_recovery_codes (user_id, code_hash) VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE SET code_hash = EXCLUDED.code_hash, created_at = NOW()`,
      [user.id, codeHash],
    );
    await client.query(
      "INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id) VALUES ($1, $2, 'recovery_code_rotated', 'user', $3)",
      [crypto.randomUUID(), user.id, user.id],
    );
    await client.query("COMMIT");
    return NextResponse.json(
      { recoveryCode },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    console.error("Recovery-code creation failed:", error);
    return NextResponse.json({ error: "Could not create a recovery code. Check database setup." }, { status: 503 });
  } finally {
    client?.release();
  }
}
