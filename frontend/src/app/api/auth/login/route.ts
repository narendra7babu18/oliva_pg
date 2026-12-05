import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, sessionCookie, type AppRole } from "@/auth";
import { getDatabaseErrorMessage, getPool } from "@/lib/database";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password) {
    return NextResponse.json({ error: "Enter your user ID and password." }, { status: 400 });
  }

  try {
    const result = await getPool().query(
      `SELECT u.id, u.username, u.display_name, u.password_hash, u.status, r.name AS role
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.username = $1`,
      [username],
    );
    const account = result.rows[0];
    if (!account || account.status !== "active" || !await bcrypt.compare(password, account.password_hash)) {
      return NextResponse.json({ error: "User ID or password is incorrect." }, { status: 401 });
    }

    const role = account.role as AppRole;
    if (!["resident", "supervisor", "owner"].includes(role)) {
      return NextResponse.json({ error: "This account cannot sign in here." }, { status: 403 });
    }

    const token = await createSessionToken({
      id: account.id,
      username: account.username,
      displayName: account.display_name,
      role,
    });
    const response = NextResponse.json({ ok: true, role, username: account.username });
    response.cookies.set(sessionCookie.name, token, sessionCookie.options);
    return response;
  } catch (error) {
    console.error("Login failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
}
