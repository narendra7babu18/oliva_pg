import { NextResponse } from "next/server";
import { sessionCookie } from "@/auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookie.name, "", { ...sessionCookie.options, maxAge: 0 });
  response.cookies.set("oliva_dev_preview", "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
