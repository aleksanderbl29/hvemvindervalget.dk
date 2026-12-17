import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

type Sql = NeonQueryFunction<false, false>;

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/**
 * Runs `query` against the Neon database. Returns `null` (and logs under
 * `[label]`) when DATABASE_URL is missing or the query throws, so pages can
 * render an empty state instead of crashing.
 */
export async function queryDb<T>(
  label: string,
  query: (sql: Sql) => Promise<T>,
): Promise<T | null> {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.error(`[${label}] DATABASE_URL is not set`);
    return null;
  }

  try {
    return await query(neon(databaseUrl));
  } catch (error) {
    console.error(`[${label}] database query failed`, { error });
    return null;
  }
}

/** Parses numeric DB values, which Postgres may return as strings. */
export function toNumber(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : Number.parseFloat(String(value));
  return Number.isFinite(parsed) ? parsed : null;
}

/** Normalises a DB date/timestamp value to `YYYY-MM-DD`. */
export function toIsoDate(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "string" && value) return value.slice(0, 10);
  return null;
}
