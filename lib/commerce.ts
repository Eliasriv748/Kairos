import Stripe from "stripe";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { db, content, transaction, queueMail } from "./db";
import { env } from "./env";
import { cookieOptions } from "./security";
import type { Item, Variant } from "./catalog";
import type { Flags } from "./content";

export type Line = { variantId: string; quantity: number };
export type Cart = {
  id: string;
  lines: Line[];
  remote_id: string | null;
  discount: string;
  provider: string;
};
export type CartView = {
  lines: {
    variantId: string;
    quantity: number;
    product: Item;
    variant: Variant;
  }[];
  total: number;
  currency: string;
  provider: string;
  discount: string;
  notice?: string;
};
type ShopifyProduct = {
  id: string;
  handle: string;
  title: string;
  vendor: string;
  productType: string;
  description: string;
  tags: string[];
  featuredImage: { url: string } | null;
  variants: {
    nodes: {
      id: string;
      title: string;
      availableForSale: boolean;
      price: { amount: string; currencyCode: string };
    }[];
  };
};
// shortcut: variants and individual collection views are capped at 100, paginate before connecting larger selections.
const productFields = `id handle title vendor productType description tags featuredImage { url } variants(first:100) { nodes { id title availableForSale price { amount currencyCode } } }`;
// Shopify requests and product mapping. Edit visual shopping controls in components/shared/store.tsx.
export async function shopify<T>(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  const e = env();
  const response = await fetch(
    `https://${e.SHOPIFY_STORE_DOMAIN}/api/${e.SHOPIFY_API_VERSION}/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": e.SHOPIFY_STOREFRONT_TOKEN!,
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    },
  );
  const result = await response.json();
  if (!response.ok || result.errors)
    throw new Error("The shop is temporarily unavailable. Please try again.");
  return result.data as T;
}
function normalize(p: ShopifyProduct): Item {
  return {
    id: p.id,
    slug: p.handle,
    name: p.title,
    brand: p.vendor,
    category: /tea|matcha/i.test(p.productType) ? "matcha" : "fragrance",
    family: p.tags.find((t) => /^(green|woody|floral)$/.test(t)) ?? "green",
    description: p.description,
    notes: p.tags.filter((t) => t.startsWith("note:")).map((t) => t.slice(5)),
    image: p.featuredImage?.url ?? "/assets/placeholder.svg",
    variants: p.variants.nodes.map((v) => ({
      id: v.id,
      name: v.title,
      available: v.availableForSale,
      price: Math.round(Number(v.price.amount) * 100),
      currency: v.price.currencyCode,
    })),
    demo: false,
    tags: p.tags,
  };
}
const demoFragranceImages = new Map([
  ["green-hour", "/assets/fragrance-green-hour.webp"],
  ["slow-embers", "/assets/fragrance-slow-embers.webp"],
  ["white-petal", "/assets/fragrance-white-petal.webp"],
]);
// Catalog source selection and local availability.
export async function catalog(): Promise<Item[]> {
  if (env().COMMERCE_PROVIDER === "shopify") {
    const items: Item[] = [];
    let cursor: string | null = null;
    do {
      const result: {
        products: {
          nodes: ShopifyProduct[];
          pageInfo: { hasNextPage: boolean; endCursor: string };
        };
      } = await shopify(
        `query Catalog($after:String) { products(first:100,after:$after) { nodes { ${productFields} } pageInfo { hasNextPage endCursor } } }`,
        { after: cursor },
      );
      items.push(...result.products.nodes.map(normalize));
      cursor = result.products.pageInfo.hasNextPage
        ? result.products.pageInfo.endCursor
        : null;
    } while (cursor);
    return items;
  }
  return (
    db().prepare("SELECT data FROM products ORDER BY rowid").all() as {
      data: string;
    }[]
  ).map((row) => {
    const p = JSON.parse(row.data) as Item;
    return {
      ...p,
      image:
        p.demo && p.image === "/assets/placeholder.svg"
          ? (demoFragranceImages.get(p.slug) ?? p.image)
          : p.image,
      variants: p.variants.map((v) => {
        const stock = db()
          .prepare(
            "SELECT stock-reserved AS available FROM inventory WHERE variant_id=?",
          )
          .get(v.id) as { available: number } | undefined;
        return { ...v, available: v.available && (stock?.available ?? 0) > 0 };
      }),
    };
  });
}
export async function collections() {
  if (env().COMMERCE_PROVIDER !== "shopify") return [];
  return (
    await shopify<{
      collections: { nodes: { id: string; handle: string; title: string }[] };
    }>("{ collections(first:100) { nodes { id handle title } } }")
  ).collections.nodes;
}
export async function collectionProducts(handle: string) {
  const result = await shopify<{
    collection: { products: { nodes: ShopifyProduct[] } } | null;
  }>(
    `query Collection($handle:String!) { collection(handle:$handle) { products(first:100) { nodes { ${productFields} } } } }`,
    { handle },
  );
  return result.collection?.products.nodes.map(normalize) ?? [];
}
// Load or create the session cart for the current commerce provider.
export async function getCart(create = false): Promise<Cart | null> {
  const jar = await cookies();
  const id = jar.get("kairos_cart")?.value;
  if (id) {
    const row = db()
      .prepare("SELECT * FROM carts WHERE id=? AND provider=?")
      .get(id, env().COMMERCE_PROVIDER) as
      (Omit<Cart, "lines"> & { lines: string }) | undefined;
    if (row) return { ...row, lines: JSON.parse(row.lines) };
  }
  if (!create) return null;
  const next = randomUUID();
  db()
    .prepare("INSERT INTO carts(id,provider,updated) VALUES(?,?,?)")
    .run(next, env().COMMERCE_PROVIDER, Date.now());
  jar.set("kairos_cart", next, { ...cookieOptions, maxAge: 60 * 60 * 24 * 30 });
  return {
    id: next,
    provider: env().COMMERCE_PROVIDER,
    lines: [],
    remote_id: null,
    discount: "",
  };
}
export async function cartView(cart: Cart | null): Promise<CartView> {
  if (!cart?.lines.length)
    return {
      lines: [],
      total: 0,
      currency: "USD",
      provider: env().COMMERCE_PROVIDER,
      discount: cart?.discount ?? "",
    };
  const items = await catalog();
  const lines = (cart?.lines ?? []).flatMap((line) => {
    const product = items.find((p) =>
      p.variants.some((v) => v.id === line.variantId),
    );
    const variant = product?.variants.find((v) => v.id === line.variantId);
    return product && variant ? [{ ...line, product, variant }] : [];
  });
  return {
    lines,
    total: lines.reduce((sum, l) => sum + l.variant.price * l.quantity, 0),
    currency: lines[0]?.variant.currency ?? "USD",
    provider: env().COMMERCE_PROVIDER,
    discount: cart?.discount ?? "",
    ...(lines.length !== (cart?.lines.length ?? 0)
      ? {
          notice:
            "An item is no longer in the catalog. Please review your bag.",
        }
      : {}),
  };
}
const cartFields = `id checkoutUrl cost { totalAmount { amount currencyCode } } discountCodes { code applicable } lines(first:100) { nodes { id quantity merchandise { ... on ProductVariant { id availableForSale } } } }`;
type RemoteCart = {
  id: string;
  checkoutUrl: string;
  cost: { totalAmount: { amount: string; currencyCode: string } };
  discountCodes: { code: string; applicable: boolean }[];
  lines: {
    nodes: {
      id: string;
      quantity: number;
      merchandise: { id: string; availableForSale: boolean };
    }[];
  };
};
// Reconcile local cart lines with Shopify.
export async function syncShopify(cart: Cart) {
  let remote: RemoteCart | null = null;
  if (cart.remote_id)
    remote = (
      await shopify<{ cart: RemoteCart | null }>(
        `query Cart($id:ID!) { cart(id:$id) { ${cartFields} } }`,
        { id: cart.remote_id },
      )
    ).cart;
  async function mutate(
    name: string,
    args: string,
    vars: Record<string, unknown>,
    definitions: string,
  ) {
    const result = await shopify<
      Record<string, { cart: RemoteCart; userErrors: { message: string }[] }>
    >(
      `mutation Update(${definitions}) { ${name}(${args}) { cart { ${cartFields} } userErrors { message } } }`,
      vars,
    );
    if (result[name].userErrors.length)
      throw new Error(result[name].userErrors.map((e) => e.message).join(" "));
    return result[name].cart;
  }
  if (!remote) {
    remote = await mutate(
      "cartCreate",
      "input:$input",
      {
        input: {
          lines: cart.lines.map((l) => ({
            merchandiseId: l.variantId,
            quantity: l.quantity,
          })),
          discountCodes: cart.discount ? [cart.discount] : [],
        },
      },
      "$input:CartInput!",
    );
    db()
      .prepare("UPDATE carts SET remote_id=? WHERE id=?")
      .run(remote.id, cart.id);
  } else {
    const remove = remote.lines.nodes
      .filter(
        (l) =>
          !cart.lines.some((wanted) => wanted.variantId === l.merchandise.id),
      )
      .map((l) => l.id);
    if (remove.length)
      remote = await mutate(
        "cartLinesRemove",
        "cartId:$id,lineIds:$lines",
        { id: remote.id, lines: remove },
        "$id:ID!,$lines:[ID!]!",
      );
    const updates = remote.lines.nodes.flatMap((l) => {
      const wanted = cart.lines.find((w) => w.variantId === l.merchandise.id);
      return wanted && wanted.quantity !== l.quantity
        ? [{ id: l.id, quantity: wanted.quantity }]
        : [];
    });
    if (updates.length)
      remote = await mutate(
        "cartLinesUpdate",
        "cartId:$id,lines:$lines",
        { id: remote.id, lines: updates },
        "$id:ID!,$lines:[CartLineUpdateInput!]!",
      );
    const additions = cart.lines
      .filter(
        (l) =>
          !remote!.lines.nodes.some((r) => r.merchandise.id === l.variantId),
      )
      .map((l) => ({ merchandiseId: l.variantId, quantity: l.quantity }));
    if (additions.length)
      remote = await mutate(
        "cartLinesAdd",
        "cartId:$id,lines:$lines",
        { id: remote.id, lines: additions },
        "$id:ID!,$lines:[CartLineInput!]!",
      );
    remote = await mutate(
      "cartDiscountCodesUpdate",
      "cartId:$id,discountCodes:$codes",
      { id: remote.id, codes: cart.discount ? [cart.discount] : [] },
      "$id:ID!,$codes:[String!]!",
    );
  }
  if (remote.discountCodes.some((d) => !d.applicable))
    throw new Error("This discount code is not applicable to your bag.");
  return remote;
}
// Serialize cart writes for each session.
export async function withCartLock<T>(
  id: string,
  work: () => Promise<T>,
): Promise<T> {
  const token = randomUUID();
  const result = db()
    .prepare(
      "INSERT INTO cart_locks VALUES(?,?,?) ON CONFLICT(cart_id) DO UPDATE SET token=excluded.token,expires=excluded.expires WHERE expires<?",
    )
    .run(id, token, Date.now() + 300000, Date.now());
  if (!result.changes)
    throw new Error("Your bag is being updated. Please try again in a moment.");
  try {
    return await work();
  } finally {
    db()
      .prepare("DELETE FROM cart_locks WHERE cart_id=? AND token=?")
      .run(id, token);
  }
}
export async function updateCart(
  variantId: string,
  quantity: number,
  discount?: string,
) {
  const owner = await getCart(true);
  return withCartLock(owner!.id, () =>
    updateCartUnlocked(variantId, quantity, discount),
  );
}
async function updateCartUnlocked(
  variantId: string,
  quantity: number,
  discount?: string,
) {
  const cart = (await getCart(true))!;
  const held = db()
    .prepare(
      "SELECT id,session_id,status FROM orders WHERE cart_id=? AND status IN ('creating','pending','processing')",
    )
    .get(cart.id) as
    { id: string; session_id: string | null; status: string } | undefined;
  if (held) {
    if (held.status !== "pending" || !held.session_id)
      throw new Error(
        "A payment is being processed for this bag. Please wait for confirmation before changing it.",
      );
    const session = await stripe().checkout.sessions.retrieve(held.session_id);
    if (session.status === "open")
      await stripe().checkout.sessions.expire(session.id);
    else if (session.status !== "expired")
      throw new Error(
        "Your checkout has completed. Please wait for payment confirmation before changing your bag.",
      );
    transaction(() => releaseOrder(held.id, "expired"));
  }
  const view = await cartView(cart);
  const items = await catalog();
  const variant = items
    .flatMap((p) => p.variants)
    .find((v) => v.id === variantId);
  if (quantity > 0 && (!variant || !variant.available))
    throw new Error("This selection is unavailable.");
  if (
    quantity > 0 &&
    view.lines.some((l) => l.variant.currency !== variant!.currency)
  )
    throw new Error("A bag can only contain one currency.");
  cart.lines = cart.lines.filter((l) => l.variantId !== variantId);
  if (quantity) cart.lines.push({ variantId, quantity });
  if (cart.lines.length > 50)
    throw new Error("Your bag has reached its item limit.");
  if (discount !== undefined) cart.discount = discount;
  if (cart.provider === "shopify") await syncShopify(cart);
  db()
    .prepare("UPDATE carts SET lines=?,discount=?,updated=? WHERE id=?")
    .run(JSON.stringify(cart.lines), cart.discount, Date.now(), cart.id);
  return cartView(cart);
}
// Stripe client and inventory hold helpers.
export function stripe() {
  return new Stripe(env().STRIPE_SECRET_KEY!, {
    httpClient: Stripe.createFetchHttpClient(),
    timeout: 15000,
    maxNetworkRetries: 2,
  });
}
export type OrderLine = Line & {
  product: string;
  price: number;
  stripePrice: string;
};
export function releaseOrder(id: string, status: string) {
  const row = db()
    .prepare("SELECT lines,status FROM orders WHERE id=?")
    .get(id) as { lines: string; status: string } | undefined;
  if (!row || !["creating", "pending", "processing"].includes(row.status))
    return;
  for (const line of JSON.parse(row.lines) as OrderLine[])
    db()
      .prepare("UPDATE inventory SET reserved=reserved-? WHERE variant_id=?")
      .run(line.quantity, line.variantId);
  db().prepare("UPDATE orders SET status=? WHERE id=?").run(status, id);
}
// Checkout handoff for demo, Shopify, or Stripe.
export async function checkout() {
  const cart = await getCart();
  if (!cart) throw new Error("Your bag is empty.");
  return withCartLock(cart.id, () => checkoutUnlocked());
}
async function checkoutUnlocked() {
  const cart = await getCart();
  const view = await cartView(cart);
  if (!cart || !view.lines.length) throw new Error("Your bag is empty.");
  const active = db()
    .prepare(
      "SELECT session_id,status FROM orders WHERE cart_id=? AND status IN ('creating','pending','processing')",
    )
    .get(cart.id) as { session_id: string | null; status: string } | undefined;
  if (active) {
    if (active.status === "pending" && active.session_id) {
      const session = await stripe().checkout.sessions.retrieve(
        active.session_id,
      );
      if (session.status === "open" && session.url)
        return { url: session.url, demo: false };
    }
    throw new Error(
      "A checkout for this bag is already being processed. Please wait or contact Kairos.",
    );
  }
  if (view.notice || view.lines.some((l) => !l.variant.available))
    throw new Error("Your bag has changed. Please review availability.");
  if (cart.provider === "demo") return { url: "/checkout?demo=1", demo: true };
  if (!content<Flags>("flags").approvedPolicies)
    throw new Error("Checkout opens after Kairos approves its store policies.");
  if (cart.provider === "shopify") {
    const remote = await syncShopify(cart);
    if (remote.lines.nodes.some((l) => !l.merchandise.availableForSale))
      throw new Error("An item has become unavailable.");
    return { url: remote.checkoutUrl, demo: false };
  }
  return stripeCheckout(cart, view);
}
export async function stripeCheckout(cart: Cart, view: CartView) {
  const lines: OrderLine[] = view.lines.map((l) => {
    if (l.product.demo || !l.variant.stripePrice)
      throw new Error(
        "Demo products cannot be purchased. Configure approved Stripe products first.",
      );
    return {
      variantId: l.variantId,
      quantity: l.quantity,
      product: l.product.name,
      price: l.variant.price,
      stripePrice: l.variant.stripePrice,
    };
  });
  // Verify configured Stripe prices against the server catalog before holding stock.
  for (const line of lines) {
    const price = await stripe().prices.retrieve(line.stripePrice);
    if (
      !price.active ||
      price.type !== "one_time" ||
      price.unit_amount !== line.price ||
      price.currency !== view.currency.toLowerCase()
    )
      throw new Error("A configured price needs review before checkout.");
  }
  const orderId = randomUUID();
  transaction(() => {
    for (const line of lines) {
      const result = db()
        .prepare(
          "UPDATE inventory SET reserved=reserved+? WHERE variant_id=? AND stock-reserved>=?",
        )
        .run(line.quantity, line.variantId, line.quantity);
      if (!result.changes)
        throw new Error("Not enough inventory for this quantity.");
    }
    db()
      .prepare(
        "INSERT INTO orders(id,cart_id,status,lines,amount,currency,created,expires) VALUES(?,?,'creating',?,?,?,?,?)",
      )
      .run(
        orderId,
        cart.id,
        JSON.stringify(lines),
        view.total,
        view.currency,
        Date.now(),
        Date.now() + 30 * 60000,
      );
  });
  // Ambiguous provider failures retain their hold until authenticated reconciliation resolves the session.
  {
    const e = env();
    const session = await stripe().checkout.sessions.create(
      {
        mode: "payment",
        client_reference_id: orderId,
        metadata: { orderId },
        line_items: lines.map((l) => ({
          price: l.stripePrice,
          quantity: l.quantity,
        })),
        success_url: `${e.SITE_URL}/order/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${e.SITE_URL}/order/cancelled`,
        expires_at: Math.floor(Date.now() / 1000) + 1800,
        automatic_tax: { enabled: e.STRIPE_AUTOMATIC_TAX === "true" },
        shipping_address_collection: {
          allowed_countries: e.SHIPPING_COUNTRIES.split(
            ",",
          ) as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry[],
        },
        ...(e.STRIPE_SHIPPING_RATE
          ? { shipping_options: [{ shipping_rate: e.STRIPE_SHIPPING_RATE }] }
          : {}),
        allow_promotion_codes: true,
      },
      { idempotencyKey: `checkout:${orderId}` },
    );
    db()
      .prepare(
        "UPDATE orders SET session_id=?,status='pending' WHERE id=? AND status='creating'",
      )
      .run(session.id, orderId);
    if (!session.url) throw new Error("Checkout URL unavailable");
    return { url: session.url, demo: false };
  }
}
// Apply verified Stripe events and update orders and stock.
export function processStripeEvent(event: Stripe.Event) {
  transaction(() => {
    if (db().prepare("SELECT id FROM events WHERE id=?").get(event.id)) return;
    const session = event.data.object as Stripe.Checkout.Session;
    const row = db()
      .prepare("SELECT * FROM orders WHERE id=?")
      .get(session.metadata?.orderId ?? "") as
      | {
          id: string;
          status: string;
          lines: string;
          session_id: string | null;
          currency: string;
          cart_id: string;
        }
      | undefined;
    if (event.type.startsWith("checkout.session.") && row) {
      if (row.session_id && row.session_id !== session.id)
        throw new Error("Session mismatch");
      const paid =
        [
          "checkout.session.completed",
          "checkout.session.async_payment_succeeded",
        ].includes(event.type) &&
        ["paid", "no_payment_required"].includes(session.payment_status);
      if (paid && row.status !== "paid") {
        if (!["creating", "pending", "processing"].includes(row.status))
          throw new Error("Paid order needs manual inventory reconciliation");
        for (const line of JSON.parse(row.lines) as OrderLine[])
          db()
            .prepare(
              "UPDATE inventory SET stock=stock-?,reserved=reserved-? WHERE variant_id=?",
            )
            .run(line.quantity, line.quantity, line.variantId);
        db()
          .prepare("UPDATE orders SET status='paid',session_id=? WHERE id=?")
          .run(session.id, row.id);
        db()
          .prepare("UPDATE carts SET lines='[]',remote_id=NULL WHERE id=?")
          .run(row.cart_id);
        if (session.customer_details?.email)
          queueMail(
            session.customer_details.email,
            "Your Kairos order is confirmed",
            `Thank you. Your payment has been confirmed for order ${row.id}. Kairos will prepare your order. Final delivery timing follows the approved shipping policy.`,
          );
      } else if (
        event.type === "checkout.session.completed" &&
        ["creating", "pending"].includes(row.status)
      )
        db()
          .prepare(
            "UPDATE orders SET status='processing',session_id=? WHERE id=?",
          )
          .run(session.id, row.id);
      else if (
        [
          "checkout.session.expired",
          "checkout.session.async_payment_failed",
        ].includes(event.type)
      )
        releaseOrder(
          row.id,
          event.type.endsWith("expired") ? "expired" : "failed",
        );
    }
    db()
      .prepare("INSERT INTO events VALUES(?,?,?)")
      .run(event.id, event.type, Date.now());
  });
}
