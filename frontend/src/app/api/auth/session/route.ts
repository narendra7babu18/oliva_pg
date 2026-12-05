import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, sessionCookie } from "@/auth";
import { getActiveSessionUser } from "@/lib/authorization";
import { getDatabaseErrorMessage } from "@/lib/database";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("oliva_session")?.value;
  try {
    const user = await getActiveSessionUser(token);
    const response = NextResponse.json({ user }, { headers: { "Cache-Control": "private, no-store" } });
    if (user) {
      response.cookies.set(sessionCookie.name, await createSessionToken(user), sessionCookie.options);
    } else {
      response.cookies.delete(sessionCookie.name);
    }
    return response;
  } catch (error) {
    console.error("Session account check failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
}
