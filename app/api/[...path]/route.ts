import { NextResponse } from "next/server";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { cookies } from "next/headers";
import { z } from "zod";
import {
  admin,
  checkOrigin,
  cookieOptions,
  hash,
  limit,
  requireAdmin,
  verifyPassword,
} from "@/lib/security";
import { audit, content, db, transaction, queueMail } from "@/lib/db";
import {
  cartView,
  catalog,
  checkout,
  getCart,
  processStripeEvent,
  stripe,
  updateCart,
} from "@/lib/commerce";
import { env } from "@/lib/env";
import { availableSlots, cancelReservation, reserve } from "@/lib/reservations";
import {
  contentSchemas,
  itemSchema,
  reservationSchema,
  slotSchema,
} from "@/lib/validation";
import type { Brand, Item } from "@/lib/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };
const ok = (value: unknown) =>
  NextResponse.json(value, { headers: { "Cache-Control": "no-store" } });
async function readBytes(request: Request, max: number) {
  if (Number(request.headers.get("content-length") ?? 0) > max)
    throw new Error("Request too large");
  const reader = request.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) {
        await reader.cancel();
        throw new Error("Request too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}
async function read(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 250000)
    throw new Error("Request too large");
  return JSON.parse((await readBytes(request, 250000)).toString("utf8"));
}
// Read-only cart, reservation, and admin views.
export async function GET(_request: Request, context: Context) {
  const path = (await context.params).path.join("/");
  try {
    if (path === "cart") return ok(await cartView(await getCart()));
    if (path === "reservations") return ok(availableSlots());
    if (path === "admin/fragrance-feature-targets") {
      if (!(await admin()))
        return NextResponse.json(
          { error: "Authentication required" },
          { status: 401 },
        );
      const products = await catalog();
      return ok({
        brand: content<Brand[]>("brands").map(({ slug, name }) => ({
          slug,
          name,
        })),
        product: products
          .filter((item) => item.category === "fragrance")
          .map(({ slug, name }) => ({ slug, name })),
      });
    }
    if (path === "admin") {
      const user = await admin();
      if (!user) return ok({ authenticated: false });
      return ok({
        authenticated: true,
        user: user.email,
        provider: env().COMMERCE_PROVIDER,
        content: db().prepare("SELECT * FROM content").all(),
        products: db()
          .prepare("SELECT data FROM products")
          .all()
          .map((r) => JSON.parse(r.data as string)),
        inventory: db().prepare("SELECT * FROM inventory").all(),
        slots: db()
          .prepare("SELECT * FROM slots ORDER BY starts DESC LIMIT 200")
          .all(),
        reservations: db()
          .prepare(
            "SELECT r.id,r.name,r.email,r.guests,r.status,s.title,s.starts FROM reservations r JOIN slots s ON s.id=r.slot_id ORDER BY r.created DESC LIMIT 200",
          )
          .all(),
        orders: db()
          .prepare(
            "SELECT id,status,amount,currency,created FROM orders ORDER BY created DESC LIMIT 200",
          )
          .all(),
        inquiries: db()
          .prepare("SELECT * FROM inquiries ORDER BY created DESC LIMIT 100")
          .all(),
        audit: db()
          .prepare("SELECT * FROM audit ORDER BY created DESC LIMIT 100")
          .all(),
        outbox: db()
          .prepare(
            "SELECT id,recipient,subject,sent,attempts FROM outbox ORDER BY rowid DESC LIMIT 100",
          )
          .all(),
      });
    }
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch {
    return NextResponse.json(
      { error: "Service temporarily unavailable. Please try again." },
      { status: 503 },
    );
  }
}
// Writes for storefront forms, checkout, and admin.
export async function POST(request: Request, context: Context) {
  const path = (await context.params).path.join("/");
  try {
    // Verify Stripe’s signature before applying any payment updates.
    if (path === "stripe/webhook") {
      if (env().COMMERCE_PROVIDER !== "stripe")
        return NextResponse.json({ error: "Disabled" }, { status: 404 });
      const body = (await readBytes(request, 1000000)).toString("utf8");
      const signature = request.headers.get("stripe-signature");
      if (!signature || body.length > 1000000)
        return NextResponse.json({ error: "Invalid webhook" }, { status: 400 });
      let event;
      try {
        event = stripe().webhooks.constructEvent(
          body,
          signature,
          env().STRIPE_WEBHOOK_SECRET!,
        );
      } catch {
        return NextResponse.json(
          { error: "Invalid signature" },
          { status: 400 },
        );
      }
      try {
        processStripeEvent(event);
      } catch (error) {
        console.error("Stripe event processing failed", event.id, error);
        return NextResponse.json({ error: "Retry event" }, { status: 500 });
      }
      return ok({ received: true });
    }
    checkOrigin(request);
    // Private admin sign-in.
    if (path === "admin/login") {
      const value = z
        .object({
          email: z.string().trim().email().toLowerCase(),
          password: z.string().min(1).max(200),
        })
        .parse(await read(request));
      limit(`login:${hash(value.email)}`, 5);
      limit("login:global", 100);
      const user = db()
        .prepare("SELECT * FROM admins WHERE email=?")
        .get(value.email) as { id: string; password_hash: string } | undefined;
      // Always perform scrypt so an unknown email follows the same expensive path.
      const valid = verifyPassword(
        value.password,
        user?.password_hash ??
          `00000000000000000000000000000000:${"00".repeat(64)}`,
      );
      if (!user || !valid)
        return NextResponse.json(
          { error: "Email or password is incorrect." },
          { status: 401 },
        );
      const token = randomBytes(32).toString("hex");
      db().prepare("DELETE FROM sessions WHERE expires<?").run(Date.now());
      db()
        .prepare("INSERT INTO sessions VALUES(?,?,?)")
        .run(hash(token), user.id, Date.now() + 8 * 3600000);
      (await cookies()).set("kairos_admin", token, {
        ...cookieOptions,
        maxAge: 8 * 3600,
      });
      audit(user.id, "login", "session");
      return ok({ success: true });
    }
    // Admin requests share the session and origin checks.
    if (path.startsWith("admin/")) {
      const user = await requireAdmin();
      if (path === "admin/logout") {
        const jar = await cookies();
        const token = jar.get("kairos_admin")?.value;
        if (token)
          db()
            .prepare("DELETE FROM sessions WHERE token_hash=?")
            .run(hash(token));
        jar.delete("kairos_admin");
        return ok({ success: true });
      }
      // Store an approved image and return its public path.
      if (path === "admin/upload") {
        const bytesBody = await readBytes(request, 5 * 1024 * 1024 + 10000);
        const form = await new Response(bytesBody, {
          headers: {
            "Content-Type": request.headers.get("content-type") ?? "",
          },
        }).formData();
        const file = form.get("image");
        if (!(file instanceof File) || file.size > 5 * 1024 * 1024)
          throw new Error("Choose an image smaller than 5 MB.");
        const bytes = Buffer.from(await file.arrayBuffer());
        const ext = bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
          ? "png"
          : bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
            ? "jpg"
            : bytes.toString("ascii", 0, 4) === "RIFF" &&
                bytes.toString("ascii", 8, 12) === "WEBP"
              ? "webp"
              : null;
        if (!ext)
          throw new Error("Only PNG, JPEG, and WebP images are supported.");
        await mkdir("public/uploads", { recursive: true });
        const name = `${randomUUID()}.${ext}`;
        await writeFile(`public/uploads/${name}`, bytes);
        audit(user.id, "upload", name);
        return ok({ url: `/uploads/${name}` });
      }
      const body = await read(request);
      // Validate edited copy and use the version number to prevent overwriting newer edits.
      if (path === "admin/content") {
        const { key, value, version } = z
          .object({
            key: z.enum([
              "home",
              "homeEditorial",
              "settings",
              "faq",
              "about",
              "flags",
              "brands",
              "fragranceFeatures",
              "menu",
              "quiz",
              "policies",
              "sections",
            ]),
            value: z.unknown(),
            version: z.number().int(),
          })
          .parse(body);
        const parsed = contentSchemas[key].parse(value);
        transaction(() => {
          const result = db()
            .prepare(
              "UPDATE content SET value=?,version=version+1 WHERE key=? AND version=?",
            )
            .run(JSON.stringify(parsed), key, version);
          if (!result.changes)
            throw new Error(
              "This content changed in another session. Reload before saving.",
            );
          audit(user.id, "content.update", key);
        });
        return ok({ success: true });
      }
      // Update local product data and its variants.
      if (path === "admin/product") {
        if (env().COMMERCE_PROVIDER === "shopify")
          throw new Error("Manage commerce data in Shopify.");
        const product = itemSchema.parse(body);
        transaction(() => {
          const existing = db()
            .prepare("SELECT data FROM products WHERE id=?")
            .get(product.id) as { data: string } | undefined;
          const old = existing ? (JSON.parse(existing.data) as Item) : null;
          for (const removed of old?.variants.filter(
            (v) => !product.variants.some((next) => next.id === v.id),
          ) ?? []) {
            const inventory = db()
              .prepare("SELECT reserved FROM inventory WHERE variant_id=?")
              .get(removed.id) as { reserved: number };
            if (inventory.reserved)
              throw new Error(
                "Cannot remove a variant held by an active checkout.",
              );
          }
          for (const v of product.variants) {
            const owner = db()
              .prepare("SELECT data FROM products WHERE id<>?")
              .all(product.id) as { data: string }[];
            if (
              owner.some((r) =>
                (JSON.parse(r.data) as Item).variants.some(
                  (other) => other.id === v.id,
                ),
              )
            )
              throw new Error(
                "Variant IDs must be unique across all products.",
              );
          }
          db()
            .prepare(
              "INSERT INTO products(id,slug,data) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,data=excluded.data",
            )
            .run(product.id, product.slug, JSON.stringify(product));
          for (const v of product.variants)
            db()
              .prepare(
                "INSERT OR IGNORE INTO inventory(variant_id,stock) VALUES(?,0)",
              )
              .run(v.id);
          audit(user.id, "product.save", product.id);
        });
        return ok({ success: true });
      }
      // Update stock for a local variant.
      if (path === "admin/inventory") {
        if (env().COMMERCE_PROVIDER === "shopify")
          throw new Error("Manage inventory in Shopify.");
        const value = z
          .object({
            variantId: z.string().min(1),
            stock: z.number().int().min(0).max(1000000),
          })
          .parse(body);
        transaction(() => {
          const result = db()
            .prepare(
              "UPDATE inventory SET stock=? WHERE variant_id=? AND reserved<=?",
            )
            .run(value.stock, value.variantId, value.stock);
          if (!result.changes)
            throw new Error("Stock cannot be lower than reserved quantities.");
          audit(user.id, "inventory.set", `${value.variantId}:${value.stock}`);
        });
        return ok({ success: true });
      }
      // Create or edit a reservation slot.
      if (path === "admin/slot") {
        const value = slotSchema.parse(body);
        const id = value.id ?? randomUUID();
        transaction(() => {
          const taken = db()
            .prepare(
              "SELECT COALESCE(SUM(guests),0) AS count FROM reservations WHERE slot_id=? AND status='confirmed'",
            )
            .get(id) as { count: number };
          if (taken.count > value.capacity)
            throw new Error("Capacity cannot be lower than confirmed guests.");
          const old = db()
            .prepare("SELECT starts FROM slots WHERE id=?")
            .get(id) as { starts: string } | undefined;
          if (old && old.starts !== value.starts && taken.count)
            throw new Error(
              "Cancel confirmed reservations before changing their time.",
            );
          db()
            .prepare(
              "INSERT INTO slots VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,starts=excluded.starts,capacity=excluded.capacity,enabled=excluded.enabled",
            )
            .run(
              id,
              value.title,
              value.starts,
              value.capacity,
              Number(value.enabled),
            );
          audit(user.id, "slot.save", id);
        });
        return ok({ success: true });
      }
      if (path === "admin/reservation/cancel") {
        const { id } = z.object({ id: z.string().uuid() }).parse(body);
        transaction(() => {
          const r = db()
            .prepare(
              "SELECT email FROM reservations WHERE id=? AND status='confirmed'",
            )
            .get(id) as { email: string } | undefined;
          if (!r) throw new Error("Confirmed reservation not found");
          db()
            .prepare("UPDATE reservations SET status='cancelled' WHERE id=?")
            .run(id);
          queueMail(
            r.email,
            "Kairos reservation update",
            "Your reservation has been cancelled by Kairos. Please contact us for assistance.",
          );
          audit(user.id, "reservation.cancel", id);
        });
        return ok({ success: true });
      }
    }
    // Storefront bag updates.
    if (path === "cart") {
      limit(`cart:${(await getCart())?.id ?? "new"}`, 120, 60000);
      const body = z
        .object({
          variantId: z.string().min(1).max(200),
          quantity: z.number().int().min(0).max(20),
          discount: z.string().trim().max(80).optional(),
        })
        .parse(await read(request));
      return ok(await updateCart(body.variantId, body.quantity, body.discount));
    }
    // Create the appropriate checkout session.
    if (path === "checkout") {
      limit(`checkout:${(await getCart())?.id ?? "new"}`, 10, 60000);
      return ok(await checkout());
    }
    // Book an available slot.
    if (path === "reservations") {
      const value = reservationSchema.parse(await read(request));
      limit(`reservation:${hash(value.email)}`, 5);
      limit("reservation:global", 100);
      return ok(reserve(value));
    }
    // Cancel a reservation using its private token.
    if (path === "reservations/cancel") {
      const { token } = z
        .object({ token: z.string().regex(/^[a-f0-9]{64}$/) })
        .parse(await read(request));
      cancelReservation(token);
      return ok({ success: true });
    }
    // Save a contact inquiry.
    if (path === "contact") {
      const value = z
        .object({
          name: z.string().trim().min(1).max(120),
          email: z.string().trim().email().toLowerCase().max(254),
          message: z.string().trim().min(10).max(5000),
          website: z.string().max(0).optional(),
        })
        .parse(await read(request));
      limit(`contact:${hash(value.email)}`, 3);
      limit("contact:global", 40);
      transaction(() => {
        db()
          .prepare("INSERT INTO inquiries VALUES(?,?,?,?,?)")
          .run(
            randomUUID(),
            value.name,
            value.email,
            value.message,
            Date.now(),
          );
        if (env().CONTACT_EMAIL)
          queueMail(
            env().CONTACT_EMAIL!,
            "New Kairos inquiry",
            `${value.name} <${value.email}>\n\n${value.message}`,
          );
      });
      return ok({ success: true });
    }
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (error) {
    const message =
      error instanceof z.ZodError
        ? error.issues
            .map((i) => `${i.path.join(".")}: ${i.message}`)
            .join("; ")
        : error instanceof Error
          ? error.message
          : "Request failed";
    const safe =
      /SQLITE|constraint|UNIQUE|fetch failed|API key|sk_|whsec_/i.test(message)
        ? "Unable to save. Check for duplicate entries or unavailable services."
        : message;
    return NextResponse.json(
      { error: safe },
      {
        status:
          message === "Authentication required"
            ? 401
            : /origin/.test(message)
              ? 403
              : 400,
      },
    );
  }
}
