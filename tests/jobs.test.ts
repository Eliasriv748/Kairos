import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
process.env.DATABASE_PATH = `./data/test-jobs-${randomUUID()}.sqlite`;
process.env.COMMERCE_PROVIDER = "stripe";
process.env.STRIPE_SECRET_KEY = "sk_test_fixture";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_fixture";
process.env.EMAIL_API_KEY = "re_fixture";
process.env.EMAIL_FROM = "sender@example.com";
const { db, queueMail } = await import("../lib/db");
const { runJobs } = await import("../lib/jobs");
test("transactional email retries reuse a stable idempotency key and respect delivery leases", async () => {
  queueMail(
    "fixture@example.com",
    "Fixture confirmation",
    "This is a local fixture.",
  );
  const original = globalThis.fetch;
  const keys: string[] = [];
  let fail = true;
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "https://api.resend.com/emails");
    keys.push(new Headers(init?.headers).get("Idempotency-Key")!);
    return Response.json({ id: "email_fixture" }, { status: fail ? 503 : 200 });
  };
  try {
    let result = await runJobs();
    assert.equal(result.failures.length, 1);
    result = await runJobs();
    assert.equal(keys.length, 1);
    assert.equal(result.sent, 0);
    db().prepare("UPDATE outbox SET lease_until=0").run();
    fail = false;
    result = await runJobs();
    assert.equal(result.sent, 1);
    assert.equal(keys[0], keys[1]);
    await runJobs();
    assert.equal(keys.length, 2);
    assert.equal(
      db().prepare("SELECT attempts FROM outbox").get()?.attempts,
      2,
    );
  } finally {
    globalThis.fetch = original;
  }
});
test("authenticated session reconciliation releases only proven expired or absent holds", async () => {
  const expiredId = randomUUID();
  const absentId = randomUUID();
  for (const [id, session] of [
    [expiredId, "cs_expired_fixture"],
    [absentId, null],
  ]) {
    db()
      .prepare(
        "UPDATE inventory SET reserved=reserved+1 WHERE variant_id='tea-02-50'",
      )
      .run();
    db()
      .prepare(
        "INSERT INTO orders(id,cart_id,session_id,status,lines,amount,currency,created,expires) VALUES(?,?,?,'creating',?,2200,'USD',?,?)",
      )
      .run(
        id,
        `cart-${id}`,
        session,
        JSON.stringify([{ variantId: "tea-02-50", quantity: 1 }]),
        Date.now() - 40 * 60000,
        Date.now() - 10 * 60000,
      );
  }
  const original = globalThis.fetch;
  globalThis.fetch = async (input) =>
    String(input).includes("cs_expired_fixture")
      ? Response.json({
          id: "cs_expired_fixture",
          object: "checkout.session",
          status: "expired",
          payment_status: "unpaid",
          metadata: { orderId: expiredId },
        })
      : Response.json({
          object: "list",
          data: [],
          has_more: false,
          url: "/v1/checkout/sessions",
        });
  try {
    const result = await runJobs();
    assert.equal(result.reconciled, 2);
    assert.deepEqual(result.failures, []);
    assert.equal(
      db().prepare("SELECT status FROM orders WHERE id=?").get(expiredId)
        ?.status,
      "expired",
    );
    assert.equal(
      db().prepare("SELECT status FROM orders WHERE id=?").get(absentId)
        ?.status,
      "failed",
    );
    assert.equal(
      db()
        .prepare("SELECT reserved FROM inventory WHERE variant_id='tea-02-50'")
        .get()?.reserved,
      0,
    );
  } finally {
    globalThis.fetch = original;
  }
});
