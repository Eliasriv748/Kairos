import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
process.env.DATABASE_PATH = `./data/test-${randomUUID()}.sqlite`;
process.env.SITE_URL = "http://localhost:3000";
process.env.COMMERCE_PROVIDER = "demo";
const { db, content, transaction } = await import("../lib/db");
const { passwordHash, verifyPassword, checkOrigin, limit, hash } =
  await import("../lib/security");
const { reserve, availableSlots, cancelReservation } =
  await import("../lib/reservations");
const { catalog, processStripeEvent } = await import("../lib/commerce");
const { sampleProducts, recommend } = await import("../lib/catalog");
const { itemSchema, reservationSchema, contentSchemas } =
  await import("../lib/validation");
const { env } = await import("../lib/env");
test("environment rejects incomplete integrations and accidental live payments", () => {
  process.env.COMMERCE_PROVIDER = "stripe";
  assert.throws(env, /requires/);
  process.env.STRIPE_SECRET_KEY = "sk_live_test";
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
  assert.throws(env, /Live payments/);
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_WEBHOOK_SECRET;
  process.env.COMMERCE_PROVIDER = "demo";
});
test("seed is repeatable and creates no real availability or administrator", () => {
  db();
  db();
  assert.equal(db().prepare("SELECT COUNT(*) AS n FROM products").get()?.n, 5);
  assert.equal(availableSlots().length, 0);
  assert.equal(db().prepare("SELECT COUNT(*) AS n FROM admins").get()?.n, 0);
});
test("passwords are salted; request origin and rate limits are enforced", () => {
  const a = passwordHash("a long secure password");
  assert.notEqual(a, passwordHash("a long secure password"));
  assert(verifyPassword("a long secure password", a));
  assert(!verifyPassword("incorrect", a));
  assert.throws(
    () =>
      checkOrigin(
        new Request("http://localhost:3000/api/cart", {
          headers: { origin: "https://evil.example" },
        }),
      ),
    /origin/,
  );
  checkOrigin(
    new Request("http://localhost:3000/api/cart", {
      headers: { origin: "http://localhost:3000" },
    }),
  );
  limit("test", 1);
  assert.throws(() => limit("test", 1), /Too many/);
});
test("trust boundaries reject invalid quantities, image URLs and script injection paths", () => {
  assert(
    !reservationSchema.safeParse({
      slotId: randomUUID(),
      name: "A",
      email: "a@example.com",
      guests: -1,
    }).success,
  );
  assert(
    !itemSchema.safeParse({
      ...sampleProducts[0],
      image: "javascript:alert(1)",
    }).success,
  );
  assert(
    !itemSchema.safeParse({ ...sampleProducts[0], image: "/assets/../../.env" })
      .success,
  );
  assert(!contentSchemas.quiz.safeParse([]).success);
});
test("recommendations weight family, honor availability, and break ties consistently", () => {
  const result = recommend(sampleProducts, {
    family: "woody",
    tea: "hojicha",
    mood: "warm",
    occasion: "evening",
    intensity: "intense",
    preference: "smoky",
  });
  assert.equal(result[0].product.slug, "slow-embers");
  assert.equal(result[0].score, 8);
  assert.equal(
    recommend(
      sampleProducts.map((p) => ({
        ...p,
        variants: p.variants.map((v) => ({ ...v, available: false })),
      })),
      { family: "green" },
    ).length,
    0,
  );
  assert.deepEqual(
    recommend(sampleProducts, {}),
    recommend(sampleProducts, {}),
  );
});
test("reservation capacity is atomic, duplicate bookings fail, cancellation is repeatable", () => {
  const flags = content<Record<string, boolean>>("flags");
  db()
    .prepare("UPDATE content SET value=? WHERE key='flags'")
    .run(JSON.stringify({ ...flags, reservations: true }));
  const slotId = randomUUID();
  db()
    .prepare("INSERT INTO slots VALUES(?,?,?,?,1)")
    .run(
      slotId,
      "Test availability",
      new Date(Date.now() + 86400000).toISOString(),
      2,
    );
  const reservation = reserve({
    slotId,
    name: "Test",
    email: "test@example.com",
    guests: 2,
  });
  assert.equal(availableSlots()[0].remaining, 0);
  assert.throws(
    () =>
      reserve({ slotId, name: "Other", email: "other@example.com", guests: 1 }),
    /enough/,
  );
  const token = new URL(
    reservation.cancellationUrl,
    "http://localhost:3000",
  ).searchParams.get("token")!;
  assert.equal(
    db()
      .prepare("SELECT token_hash FROM reservations WHERE id=?")
      .get(reservation.id)?.token_hash,
    hash(token),
  );
  cancelReservation(token);
  cancelReservation(token);
  assert.equal(availableSlots()[0].remaining, 2);
  assert.throws(() => cancelReservation("x".repeat(64)), /not found/);
  reserve({ slotId, name: "Test", email: "test@example.com", guests: 1 });
  assert.throws(
    () =>
      reserve({ slotId, name: "Test", email: "test@example.com", guests: 1 }),
    /already/,
  );
  db()
    .prepare("UPDATE content SET value=? WHERE key='flags'")
    .run(JSON.stringify(flags));
});
function order(id: string, quantity = 2) {
  db()
    .prepare(
      "UPDATE inventory SET reserved=reserved+? WHERE variant_id='scent-01-50'",
    )
    .run(quantity);
  db()
    .prepare(
      "INSERT INTO orders(id,cart_id,session_id,status,lines,amount,currency,created,expires) VALUES(?,?,?,'pending',?,28000,'USD',?,?)",
    )
    .run(
      id,
      `cart-${id}`,
      `cs_${id}`,
      JSON.stringify([
        {
          variantId: "scent-01-50",
          quantity,
          product: "Test",
          price: 14000,
          stripePrice: "price_test",
        },
      ]),
      Date.now(),
      Date.now() + 60000,
    );
}
function event(id: string, orderId: string, type: string, payment = "paid") {
  return {
    id,
    type,
    data: {
      object: {
        id: `cs_${orderId}`,
        metadata: { orderId },
        payment_status: payment,
        customer_details: { email: "buyer@example.com" },
      },
    },
  } as unknown as Stripe.Event;
}
test("webhook idempotency consumes stock once and sends one confirmation", () => {
  order("one");
  const before = db()
    .prepare("SELECT stock FROM inventory WHERE variant_id='scent-01-50'")
    .get()?.stock as number;
  const e = event("evt_1", "one", "checkout.session.completed");
  processStripeEvent(e);
  processStripeEvent(e);
  processStripeEvent(
    event("evt_2", "one", "checkout.session.async_payment_succeeded"),
  );
  assert.equal(
    db()
      .prepare("SELECT stock FROM inventory WHERE variant_id='scent-01-50'")
      .get()?.stock,
    before - 2,
  );
  assert.equal(
    db()
      .prepare(
        "SELECT COUNT(*) AS n FROM outbox WHERE subject='Your Kairos order is confirmed'",
      )
      .get()?.n,
    1,
  );
  assert.equal(
    db().prepare("SELECT status FROM orders WHERE id='one'").get()?.status,
    "paid",
  );
});
test("delayed payments hold inventory until confirmed; failures release it", () => {
  order("delayed", 1);
  processStripeEvent(
    event("evt_delayed", "delayed", "checkout.session.completed", "unpaid"),
  );
  assert.equal(
    db().prepare("SELECT status FROM orders WHERE id='delayed'").get()?.status,
    "processing",
  );
  assert.equal(
    db()
      .prepare("SELECT reserved FROM inventory WHERE variant_id='scent-01-50'")
      .get()?.reserved,
    1,
  );
  processStripeEvent(
    event(
      "evt_fail",
      "delayed",
      "checkout.session.async_payment_failed",
      "unpaid",
    ),
  );
  assert.equal(
    db()
      .prepare("SELECT reserved FROM inventory WHERE variant_id='scent-01-50'")
      .get()?.reserved,
    0,
  );
  assert.equal(
    db().prepare("SELECT status FROM orders WHERE id='delayed'").get()?.status,
    "failed",
  );
});
test("reordered unpaid events cannot reopen failed orders", () => {
  processStripeEvent(
    event("evt_unpaid_late", "delayed", "checkout.session.completed", "unpaid"),
  );
  assert.equal(
    db().prepare("SELECT status FROM orders WHERE id='delayed'").get()?.status,
    "failed",
  );
});
test("database rollback restores stock and mismatched sessions are rejected", () => {
  const before = db()
    .prepare("SELECT stock FROM inventory WHERE variant_id='scent-01-50'")
    .get()?.stock;
  assert.throws(() =>
    transaction(() => {
      db()
        .prepare("UPDATE inventory SET stock=0 WHERE variant_id='scent-01-50'")
        .run();
      throw new Error("rollback");
    }),
  );
  assert.equal(
    db()
      .prepare("SELECT stock FROM inventory WHERE variant_id='scent-01-50'")
      .get()?.stock,
    before,
  );
  order("mismatch", 1);
  const e = event("evt_wrong", "mismatch", "checkout.session.completed");
  (e.data.object as Stripe.Checkout.Session).id = "cs_wrong";
  assert.throws(() => processStripeEvent(e), /mismatch/);
  assert.equal(
    db().prepare("SELECT id FROM events WHERE id='evt_wrong'").get(),
    undefined,
  );
});
test("Shopify pagination preserves provider prices and availability", async () => {
  const original = globalThis.fetch;
  process.env.COMMERCE_PROVIDER = "shopify";
  process.env.SHOPIFY_STORE_DOMAIN = "fixture.myshopify.com";
  process.env.SHOPIFY_STOREFRONT_TOKEN = "fixture-token";
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return Response.json({
      data: {
        products: {
          nodes: [
            {
              id: `p${calls}`,
              handle: `tea-${calls}`,
              title: "Fixture tea",
              vendor: "Fixture",
              productType: "matcha",
              description: "Test",
              tags: ["green"],
              featuredImage: null,
              variants: {
                nodes: [
                  {
                    id: `v${calls}`,
                    title: "30 g",
                    availableForSale: calls === 1,
                    price: { amount: "29.50", currencyCode: "USD" },
                  },
                ],
              },
            },
          ],
          pageInfo: { hasNextPage: calls === 1, endCursor: "next" },
        },
      },
    });
  };
  try {
    const items = await catalog();
    assert.equal(items.length, 2);
    assert.equal(items[0].variants[0].price, 2950);
    assert.equal(items[1].variants[0].available, false);
    assert.equal(items[0].demo, false);
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = original;
    process.env.COMMERCE_PROVIDER = "demo";
    delete process.env.SHOPIFY_STORE_DOMAIN;
    delete process.env.SHOPIFY_STOREFRONT_TOKEN;
  }
});
