import { randomUUID } from "node:crypto";
import { db } from "../lib/db";
import { passwordHash } from "../lib/security";
if (
  !process.env.DATABASE_PATH?.includes("qa-") ||
  !process.env.KAIROS_QA_PASSWORD
)
  throw new Error("QA fixture requires an isolated QA database and password");
db()
  .prepare("INSERT INTO admins VALUES(?,?,?)")
  .run(
    randomUUID(),
    "qa@example.com",
    passwordHash(process.env.KAIROS_QA_PASSWORD),
  );
for (const status of ["paid", "failed", "processing"]) {
  const cartId = `qa-${status}-cart`;
  db()
    .prepare("INSERT INTO carts(id,provider,updated) VALUES(?,'demo',?)")
    .run(cartId, Date.now());
  db()
    .prepare(
      "INSERT INTO orders(id,cart_id,status,lines,amount,currency,created,expires) VALUES(?,?,?,'[]',0,'USD',?,?)",
    )
    .run(`qa-${status}-order`, cartId, status, Date.now(), Date.now());
}
console.log("Isolated QA fixture ready.");
