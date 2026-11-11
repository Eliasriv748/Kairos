import assert from "node:assert/strict";
import { test } from "node:test";
import Stripe from "stripe";
import { randomUUID } from "node:crypto";
process.env.DATABASE_PATH = `./data/test-webhook-${randomUUID()}.sqlite`;
process.env.COMMERCE_PROVIDER = "stripe";
process.env.STRIPE_SECRET_KEY = "sk_test_fixture";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_fixture";
process.env.SITE_URL = "http://localhost:3000";
const { db } = await import("../lib/db");
const { POST } = await import("../app/api/[...path]/route");
const sdk = new Stripe("sk_test_fixture");
const context = { params: Promise.resolve({ path: ["stripe", "webhook"] }) };
test("webhook endpoint rejects tampering, old signatures, and processes a signed event once", async () => {
  const id = randomUUID();
  const sessionId = `cs_${id}`;
  db()
    .prepare("UPDATE inventory SET reserved=1 WHERE variant_id='tea-01-30'")
    .run();
  db()
    .prepare(
      "INSERT INTO orders(id,cart_id,session_id,status,lines,amount,currency,created,expires) VALUES(?,?,?,'pending',?,2800,'USD',?,?)",
    )
    .run(
      id,
      "test-cart",
      sessionId,
      JSON.stringify([{ variantId: "tea-01-30", quantity: 1 }]),
      Date.now(),
      Date.now() + 60000,
    );
  const payload = JSON.stringify({
    id: "evt_signed_fixture",
    object: "event",
    type: "checkout.session.completed",
    data: {
      object: {
        id: sessionId,
        metadata: { orderId: id },
        payment_status: "paid",
        customer_details: { email: "fixture@example.com" },
      },
    },
  });
  const signature = sdk.webhooks.generateTestHeaderString({
    payload,
    secret: "whsec_fixture",
  });
  const send = (body: string, sig: string) =>
    POST(
      new Request("http://localhost:3000/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": sig },
        body,
      }),
      context,
    );
  assert.equal((await send(payload + " ", signature)).status, 400);
  assert.equal(
    (
      await send(
        payload,
        sdk.webhooks.generateTestHeaderString({
          payload,
          secret: "whsec_fixture",
          timestamp: 1,
        }),
      )
    ).status,
    400,
  );
  assert.equal((await send(payload, signature)).status, 200);
  assert.equal((await send(payload, signature)).status, 200);
  assert.equal(
    db().prepare("SELECT status FROM orders WHERE id=?").get(id)?.status,
    "paid",
  );
  assert.equal(
    db()
      .prepare(
        "SELECT stock,reserved FROM inventory WHERE variant_id='tea-01-30'",
      )
      .get()?.stock,
    11,
  );
  assert.equal(
    db()
      .prepare(
        "SELECT stock,reserved FROM inventory WHERE variant_id='tea-01-30'",
      )
      .get()?.reserved,
    0,
  );
  assert.equal(db().prepare("SELECT COUNT(*) AS n FROM outbox").get()?.n, 1);
});
