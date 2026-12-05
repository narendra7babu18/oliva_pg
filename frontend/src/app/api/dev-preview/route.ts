import { NextRequest, NextResponse } from "next/server";

export function GET(request: NextRequest) {
  const previewEnabled = process.env.NODE_ENV !== "production"
    && !process.env.DATABASE_URL;
  const destination = new URL(previewEnabled ? "/dashboard" : "/login", request.url);
  const response = NextResponse.redirect(destination);

  if (previewEnabled) {
    response.cookies.set("oliva_dev_preview", "enabled", {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60,
    });
  }
  return response;
}
