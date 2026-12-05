import type { AppRole, SessionUser } from "@/auth";
import { verifySessionToken } from "@/auth";
import { getPool } from "@/lib/database";

export async function getActiveSessionUser(token: string | undefined): Promise<SessionUser | null> {
  const tokenUser = token ? await verifySessionToken(token) : null;
  if (!tokenUser) return null;

  const result = await getPool().query(
    `SELECT u.id, u.username, u.display_name, u.status, u.password_changed_at, r.name AS role
     FROM users u JOIN roles r ON r.id = u.role_id
     WHERE u.id = $1`,
    [tokenUser.id],
  );
  const account = result.rows[0];
  if (!account || account.status !== "active"
    || !["resident", "supervisor", "owner"].includes(account.role)) return null;
  if (tokenUser.issuedAt !== undefined
    && tokenUser.issuedAt < Math.floor(new Date(account.password_changed_at).getTime() / 1000)) return null;

  return {
    id: account.id,
    username: account.username,
    displayName: account.display_name,
    role: account.role as AppRole,
  };
}
