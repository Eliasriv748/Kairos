import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
process.env.DATABASE_PATH = `./data/test-checkout-${randomUUID()}.sqlite`;
process.env.COMMERCE_PROVIDER = "stripe";
process.env.STRIPE_SECRET_KEY = "sk_test_fixture";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_fixture";
process.env.SITE_URL = "http://localhost:3000";
const { db } = await import("../lib/db");
const { stripeCheckout, withCartLock, cartView } =
  await import("../lib/commerce");
test("cart writes are serialized and the lock is released after an error", async () => {
  let release!: () => void;
  const pending = withCartLock(
    "lock-test",
    () =>
      new Promise<void>((resolve) => {
        release = resolve;
      }),
  );
  await assert.rejects(
    () => withCartLock("lock-test", async () => {}),
    /being updated/,
  );
  release();
  await pending;
  await assert.rejects(
    () =>
      withCartLock("lock-test", async () => {
        throw new Error("fixture");
      }),
    /fixture/,
  );
  await withCartLock("lock-test", async () => {});
});
test("Stripe checkout validates server prices and holds inventory before handoff", async () => {
  const cart = {
    id: randomUUID(),
    provider: "stripe",
    remote_id: null,
    lines: [{ variantId: "tea-01-30", quantity: 2 }],
    discount: "",
  };
  db()
    .prepare("INSERT INTO carts(id,provider,lines,updated) VALUES(?,?,?,?)")
    .run(cart.id, "stripe", JSON.stringify(cart.lines), Date.now());
  const view = await cartView(cart);
  view.lines[0].product.demo = false;
  view.lines[0].variant.stripePrice = "price_fixture";
  const original = globalThis.fetch;
  let mismatch = true;
  let created = 0;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    assert(url.startsWith("https://api.stripe.com/"));
    if (url.includes("/prices/"))
      return Response.json({
        id: "price_fixture",
        object: "price",
        active: true,
        type: "one_time",
        unit_amount: mismatch ? 1 : 2800,
        currency: "usd",
      });
    assert(url.includes("/checkout/sessions"));
    created++;
    const params = new URLSearchParams(String(init?.body ?? ""));
    assert.equal(params.get("line_items[0][price]"), "price_fixture");
    assert.equal(params.get("line_items[0][quantity]"), "2");
    assert.equal(params.get("line_items[0][price_data][unit_amount]"), null);
    assert.equal(
      db()
        .prepare("SELECT reserved FROM inventory WHERE variant_id='tea-01-30'")
        .get()?.reserved,
      2,
    );
    return Response.json({
      id: "cs_checkout_fixture",
      object: "checkout.session",
      url: "https://checkout.stripe.com/c/pay/test",
    });
  };
  try {
    await assert.rejects(() => stripeCheckout(cart, view), /configured price/);
    assert.equal(
      db()
        .prepare("SELECT reserved FROM inventory WHERE variant_id='tea-01-30'")
        .get()?.reserved,
      0,
    );
    mismatch = false;
    const result = await stripeCheckout(cart, view);
    assert.equal(result.url, "https://checkout.stripe.com/c/pay/test");
    assert.equal(created, 1);
    assert.equal(
      db().prepare("SELECT status FROM orders WHERE cart_id=?").get(cart.id)
        ?.status,
      "pending",
    );
    assert.equal(
      db()
        .prepare("SELECT stock FROM inventory WHERE variant_id='tea-01-30'")
        .get()?.stock,
      12,
    );
  } finally {
    globalThis.fetch = original;
  }
});
test("Stripe refuses fictional products", async () => {
  const cart = {
    id: randomUUID(),
    provider: "stripe",
    remote_id: null,
    lines: [{ variantId: "tea-02-50", quantity: 1 }],
    discount: "",
  };
  await assert.rejects(
    async () => stripeCheckout(cart, await cartView(cart)),
    /Demo products/,
  );
});
