import { Pool } from "pg";

const globalForPool = globalThis as typeof globalThis & { olivaPool?: Pool };

export function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!globalForPool.olivaPool) {
    globalForPool.olivaPool = new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return globalForPool.olivaPool;
}

export function getDatabaseErrorMessage(error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error
    && typeof error.code === "string"
    ? error.code
    : "";
  const message = error instanceof Error ? error.message : "";

  if (message === "DATABASE_URL is not configured") {
    return "Database configuration is missing. Set DATABASE_URL in frontend/.env.local and restart the development server.";
  }
  if (code === "28P01" || code === "28000") {
    return "PostgreSQL rejected the configured database credentials. Update DATABASE_URL in frontend/.env.local with the current Supabase Session pooler URI, then restart the development server.";
  }
  if (["ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "ETIMEDOUT"].includes(code)) {
    return "The database host could not be reached. Check the DATABASE_URL host, network access, and database availability.";
  }
  return "The authentication database is unavailable. Check the PostgreSQL configuration and connection.";
}

export function isUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

export function isAccountLimitViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23514";
}
