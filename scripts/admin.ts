import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { db, audit } from "../lib/db";
import { passwordHash } from "../lib/security";
import { z } from "zod";
const email = z.string().email().toLowerCase().parse(process.argv[2]);
let password = process.env.KAIROS_ADMIN_PASSWORD;
if (!password) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  password = await rl.question(
    "Administrator password (visible in this terminal; prefer KAIROS_ADMIN_PASSWORD): ",
  );
  rl.close();
}
z.string().min(14).max(200).parse(password);
const existing = db()
  .prepare("SELECT id FROM admins WHERE email=?")
  .get(email) as { id: string } | undefined;
const id = existing?.id ?? randomUUID();
db()
  .prepare(
    "INSERT INTO admins VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET password_hash=excluded.password_hash",
  )
  .run(id, email, passwordHash(password));
db().prepare("DELETE FROM sessions WHERE admin_id=?").run(id);
audit("local-cli", "admin.password.set", id);
console.log("Administrator configured; existing sessions revoked.");
