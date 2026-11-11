import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { env } from "./env";

export const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export function passwordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}
export function verifyPassword(password: string, stored: string) {
  const [salt, digest] = stored.split(":");
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(digest, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export async function admin() {
  const token = (await cookies()).get("kairos_admin")?.value;
  if (!token) return null;
  return db()
    .prepare(
      "SELECT admins.id,admins.email FROM sessions JOIN admins ON admins.id=sessions.admin_id WHERE token_hash=? AND expires>?",
    )
    .get(hash(token), Date.now()) as { id: string; email: string } | undefined;
}
export async function requireAdmin() {
  const user = await admin();
  if (!user) throw new Error("Authentication required");
  return user;
}
export function checkOrigin(request: Request) {
  if (request.headers.get("origin") !== new URL(env().SITE_URL).origin)
    throw new Error("Untrusted request origin");
}
export function limit(key: string, max = 10, period = 900000) {
  const sql = db();
  const now = Date.now();
  sql.prepare("DELETE FROM rate_limits WHERE reset<?").run(now);
  sql
    .prepare(
      "INSERT INTO rate_limits(key,attempts,reset) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1",
    )
    .run(key, now + period);
  const row = sql
    .prepare("SELECT attempts FROM rate_limits WHERE key=?")
    .get(key) as { attempts: number };
  if (row.attempts > max)
    throw new Error("Too many attempts. Please try again later.");
}
export const cookieOptions = {
  httpOnly: true,
  secure: new URL(env().SITE_URL).protocol === "https:",
  sameSite: "lax" as const,
  path: "/",
};
