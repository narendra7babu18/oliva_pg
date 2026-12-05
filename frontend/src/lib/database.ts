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

export function isUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}

export function isAccountLimitViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23514";
}
