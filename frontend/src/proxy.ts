import { NextRequest, NextResponse } from "next/server";
import { getActiveSessionUser } from "@/lib/authorization";
import { getDatabaseErrorMessage } from "@/lib/database";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const previewEnabled = process.env.NODE_ENV !== "production"
    && !process.env.DATABASE_URL;
  if (path.startsWith("/dashboard") && previewEnabled
    && request.cookies.get("oliva_dev_preview")?.value === "enabled") {
    return NextResponse.next();
  }

  const token = request.cookies.get("oliva_session")?.value;
  let user;
  try {
    user = await getActiveSessionUser(token);
  } catch (error) {
    console.error("Route authorization failed:", error);
    return NextResponse.json({ error: getDatabaseErrorMessage(error) }, { status: 503 });
  }
  const dashboardForRole = (role: string) => role === "owner"
    ? "/owner"
    : role === "supervisor"
      ? "/supervisor"
      : "/dashboard";

  if (path.startsWith("/login")) {
    if (user) {
      const callbackUrl = request.nextUrl.searchParams.get("callbackUrl");
      const permittedCallback = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//")
        && ((user.role === "resident"
          && ["/dashboard", "/joining", "/my-complaints", "/complaint", "/account"].some(prefix => callbackUrl.startsWith(prefix)))
          || (user.role === "supervisor"
            && ["/supervisor", "/owner/users", "/account"].some(prefix => callbackUrl.startsWith(prefix)))
          || (user.role === "owner"
            && ["/owner", "/manage-users", "/account"].some(prefix => callbackUrl.startsWith(prefix))));
      const destination = permittedCallback && callbackUrl
        ? new URL(callbackUrl, request.url)
        : new URL(dashboardForRole(user.role), request.url);
      return NextResponse.redirect(destination);
    }
    return NextResponse.next();
  }

  if (user) {
    if (path.startsWith("/dashboard") && user.role !== "resident"
      || (path.startsWith("/joining") || path.startsWith("/my-complaints") || path.startsWith("/complaint"))
        && user.role !== "resident"
      || path.startsWith("/owner") && user.role !== "owner"
        && !(path.startsWith("/owner/users") && user.role === "supervisor")
      || path.startsWith("/supervisor") && user.role !== "supervisor"
      || path.startsWith("/manage-users") && user.role !== "owner") {
      return NextResponse.redirect(new URL(dashboardForRole(user.role), request.url));
    }

    const allowed = path.startsWith("/dashboard")
        || path.startsWith("/account")
      || path.startsWith("/my-complaints")
      || path.startsWith("/joining")
      || path.startsWith("/complaint")
      || path.startsWith("/manage-users") && user.role === "owner"
      || path.startsWith("/owner") && user.role === "owner"
      || path.startsWith("/owner/users") && user.role === "supervisor"
      || path.startsWith("/supervisor") && user.role === "supervisor";
    if (allowed) return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = { matcher: ["/login", "/account/:path*", "/dashboard/:path*", "/joining/:path*", "/complaint/:path*", "/my-complaints/:path*", "/manage-users/:path*", "/owner/:path*", "/supervisor/:path*"] };
