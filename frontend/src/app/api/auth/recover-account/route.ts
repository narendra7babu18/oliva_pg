import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { PoolClient } from "pg";
import { getPool, isUniqueViolation } from "@/lib/database";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const newUsername = typeof body.newUsername === "string" && body.newUsername.trim()
    ? body.newUsername.trim().toLowerCase()
    : username;
  const recoveryCode = typeof body.recoveryCode === "string" ? body.recoveryCode : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  if (!/^[a-z0-9._-]{3,32}$/.test(username) || !/^[a-z0-9._-]{3,32}$/.test(newUsername)
    || !/^[a-f0-9]{64}$/.test(recoveryCode)
    || newPassword.length < 10 || newPassword.length > 128) {
    return NextResponse.json(
      { error: "Enter a valid user ID, recovery code, and password of 10–128 characters." },
      { status: 400 },
    );
  }

  const codeHash = crypto.createHash("sha256").update(recoveryCode).digest("hex");
  let client: PoolClient | undefined;
  try {
    client = await getPool().connect();
    await client.query("BEGIN");
    const result = await client.query(
      `SELECT u.id, u.username FROM users u
       JOIN roles r ON r.id = u.role_id
       JOIN account_recovery_codes c ON c.user_id = u.id
       WHERE u.username = $1 AND u.status = 'active'
         AND r.name IN ('resident', 'supervisor', 'owner') AND c.code_hash = $2
       FOR UPDATE OF u, c`,
      [username, codeHash],
    );
    const account = result.rows[0];
    if (!account) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "User ID or recovery code is incorrect." }, { status: 401 });
    }

    await client.query(
      "UPDATE users SET username = $1, password_hash = $2, password_changed_at = NOW() WHERE id = $3",
      [newUsername, await bcrypt.hash(newPassword, 12), account.id],
    );
    await client.query("DELETE FROM account_recovery_codes WHERE user_id = $1", [account.id]);
    await client.query(
      "INSERT INTO audit_logs (id, action, entity_type, entity_id, metadata) VALUES ($1, 'account_recovered', 'user', $2, $3)",
      [crypto.randomUUID(), account.id, JSON.stringify({ usernameChanged: newUsername !== account.username })],
    );
    await client.query("COMMIT");
    return NextResponse.json({ ok: true, message: "Account updated. Sign in with your new credentials." });
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    if (isUniqueViolation(error)) {
      return NextResponse.json({ error: "That new user ID is already in use." }, { status: 409 });
    }
    console.error("Account recovery failed:", error);
    return NextResponse.json({ error: "Could not recover account. Check database setup." }, { status: 503 });
  } finally {
    client?.release();
  }
}
