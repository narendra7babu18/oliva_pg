import { jwtVerify, SignJWT } from "jose";

export type AppRole = "resident" | "supervisor" | "owner";

export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  role: AppRole;
  issuedAt?: number;
};

const SESSION_COOKIE = "oliva_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30;

function sessionSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: SessionUser) {
  return new SignJWT({ username: user.username, displayName: user.displayName, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(sessionSecret());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, sessionSecret());
    if (
      typeof payload.sub !== "string"
      || typeof payload.username !== "string"
      || typeof payload.displayName !== "string"
      || typeof payload.iat !== "number"
      || !["resident", "supervisor", "owner"].includes(String(payload.role))
    ) return null;

    return {
      id: payload.sub,
      username: payload.username,
      displayName: payload.displayName,
      role: payload.role as AppRole,
      issuedAt: payload.iat,
    };
  } catch {
    return null;
  }
}

export const sessionCookie = {
  name: SESSION_COOKIE,
  options: {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  },
};
