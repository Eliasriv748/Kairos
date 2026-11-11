import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
process.env.DATABASE_PATH = `./data/test-shopify-${randomUUID()}.sqlite`;
process.env.COMMERCE_PROVIDER = "shopify";
process.env.SHOPIFY_STORE_DOMAIN = "fixture.myshopify.com";
process.env.SHOPIFY_STOREFRONT_TOKEN = "fixture-token";
const { db } = await import("../lib/db");
const { syncShopify } = await import("../lib/commerce");
test("Shopify Cart API creates, adds, updates, removes, and validates discounts", async () => {
  const original = globalThis.fetch;
  const calls: string[] = [];
  let remote = {
    id: "gid://shopify/Cart/fixture?key=secret",
    checkoutUrl: "https://fixture.myshopify.com/checkouts/fixture",
    cost: { totalAmount: { amount: "10", currencyCode: "USD" } },
    discountCodes: [] as { code: string; applicable: boolean }[],
    lines: {
      nodes: [] as {
        id: string;
        quantity: number;
        merchandise: { id: string; availableForSale: boolean };
      }[],
    },
  };
  const cart = {
    id: randomUUID(),
    provider: "shopify",
    remote_id: null as string | null,
    lines: [{ variantId: "variant-1", quantity: 1 }],
    discount: "",
  };
  db()
    .prepare("INSERT INTO carts(id,provider,updated) VALUES(?,'shopify',?)")
    .run(cart.id, Date.now());
  globalThis.fetch = async (_input, init) => {
    const { query, variables: v } = JSON.parse(String(init?.body));
    if (query.startsWith("query Cart"))
      return Response.json({ data: { cart: remote } });
    const operation = [
      "cartCreate",
      "cartLinesRemove",
      "cartLinesUpdate",
      "cartLinesAdd",
      "cartDiscountCodesUpdate",
    ].find((name) => query.includes(`${name}(`))!;
    assert(operation);
    calls.push(operation);
    const node = (l: { merchandiseId: string; quantity: number }) => ({
      id: `line-${l.merchandiseId}`,
      quantity: l.quantity,
      merchandise: { id: l.merchandiseId, availableForSale: true },
    });
    if (operation === "cartCreate")
      remote = { ...remote, lines: { nodes: v.input.lines.map(node) } };
    if (operation === "cartLinesRemove")
      remote.lines.nodes = remote.lines.nodes.filter(
        (l) => !v.lines.includes(l.id),
      );
    if (operation === "cartLinesUpdate")
      for (const line of v.lines) {
        remote.lines.nodes.find((l) => l.id === line.id)!.quantity =
          line.quantity;
      }
    if (operation === "cartLinesAdd")
      remote.lines.nodes.push(...v.lines.map(node));
    if (operation === "cartDiscountCodesUpdate")
      remote.discountCodes = v.codes.map((code: string) => ({
        code,
        applicable: code !== "INVALID",
      }));
    return Response.json({
      data: { [operation]: { cart: remote, userErrors: [] } },
    });
  };
  try {
    let result = await syncShopify(cart);
    assert.equal(result.checkoutUrl, remote.checkoutUrl);
    assert.equal(calls[0], "cartCreate");
    cart.remote_id = remote.id;
    cart.lines = [
      { variantId: "variant-1", quantity: 3 },
      { variantId: "variant-2", quantity: 2 },
    ];
    await syncShopify(cart);
    assert(calls.includes("cartLinesUpdate"));
    assert(calls.includes("cartLinesAdd"));
    assert.equal(remote.lines.nodes[0].quantity, 3);
    cart.lines = cart.lines.slice(1);
    cart.discount = "WELCOME";
    result = await syncShopify(cart);
    assert(calls.includes("cartLinesRemove"));
    assert.equal(result.lines.nodes.length, 1);
    assert.equal(result.discountCodes[0].code, "WELCOME");
    cart.discount = "INVALID";
    await assert.rejects(() => syncShopify(cart), /not applicable/);
  } finally {
    globalThis.fetch = original;
  }
});
