"use client";
import { useEffect, useState } from "react";
import { api } from "@/components/shared/store";
import type { Item } from "@/lib/catalog";
import { menuCategory, type MenuEntry } from "@/lib/content";
import { FragranceFeatureEditor } from "./fragrance-feature-editor";
type Value = string | number | boolean | Value[] | { [key: string]: Value };
type Row = Record<string, string | number | null>;
type State = {
  authenticated: boolean;
  user: string;
  provider: string;
  content: { key: string; value: string; version: number }[];
  products: Item[];
  inventory: Row[];
  slots: Row[];
  reservations: Row[];
  orders: Row[];
  inquiries: Row[];
  audit: Row[];
  outbox: Row[];
};
function title(key: string) {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
}
// Shared form controls for editable content.
function Fields({
  value,
  onChange,
  label,
}: {
  value: Value;
  onChange: (next: Value) => void;
  label: string;
}) {
  if (typeof value === "boolean")
    return (
      <label className="check-field">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
        />
        {title(label)}
      </label>
    );
  if (typeof value === "number")
    return (
      <label>
        {title(label)}
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </label>
    );
  if (typeof value === "string")
    return (
      <label>
        {title(label)}
        {value.length > 160 ||
        /body|story|description|shipping|returns|privacy|terms/i.test(label) ? (
          <textarea
            rows={5}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <input value={value} onChange={(e) => onChange(e.target.value)} />
        )}
      </label>
    );
  if (Array.isArray(value))
    return (
      <fieldset className="admin-fieldset">
        <legend>{title(label)}</legend>
        {value.map((v, i) => (
          <div className="admin-fieldset" key={i}>
            <Fields
              value={v}
              label={`${label} ${i + 1}`}
              onChange={(next) =>
                onChange(value.map((old, n) => (n === i ? next : old)))
              }
            />
            {!Array.isArray(v) && (
              <button
                type="button"
                className="text-button"
                disabled={value.length === 1 && typeof v === "object"}
                onClick={() => onChange(value.filter((_, n) => n !== i))}
              >
                Remove {title(label)} {i + 1}
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          className="k-button"
          onClick={() =>
            onChange([
              ...value,
              typeof value[0] === "object" ? structuredClone(value[0]) : "",
            ])
          }
        >
          Add {title(label)}
        </button>
      </fieldset>
    );
  return (
    <div className="admin-fields">
      {Object.entries(value).map(([key, v]) => (
        <Fields
          key={key}
          value={v}
          label={key}
          onChange={(next) => onChange({ ...value, [key]: next })}
        />
      ))}
    </div>
  );
}
// Content form and save feedback.
function Editor({
  label,
  value,
  save,
}: {
  label: string;
  value: Value;
  save: (v: Value) => Promise<void>;
}) {
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="admin-editor"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await save(draft);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>{title(label)}</h2>
      <Fields label={label} value={draft} onChange={setDraft} />
      <div className="admin-actions">
        <button className="k-button primary" disabled={busy}>
          {busy ? "Saving…" : `Save ${title(label)}`}
        </button>
      </div>
    </form>
  );
}
// Read-only tables for administrative records.
function Table({ rows }: { rows: Row[] }) {
  return rows.length ? (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            {Object.keys(rows[0]).map((k) => (
              <th key={k}>{title(k)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {Object.entries(row).map(([k, v]) => (
                <td key={k}>{String(v ?? "—")}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p>No entries yet.</p>
  );
}
const newProduct: Item = {
  id: "new-product",
  slug: "new-product",
  name: "New selection",
  brand: "Kairos",
  category: "fragrance",
  family: "green",
  description: "Add approved product information.",
  notes: ["Tea"],
  image: "/assets/placeholder.svg",
  demo: true,
  tags: ["green"],
  variants: [
    {
      id: "new-variant",
      name: "Standard",
      price: 0,
      currency: "USD",
      available: false,
      stripePrice: "price_replace",
    },
  ],
};
// Private admin view with sign-in and content management tabs.
export function Admin() {
  const [data, setData] = useState<State | null>(null);
  const [tab, setTab] = useState("content");
  const [message, setMessage] = useState("");
  const [upload, setUpload] = useState("");
  async function load() {
    try {
      setData(await api("admin"));
    } catch (e) {
      setMessage((e as Error).message);
    }
  }
  useEffect(() => {
    let active = true;
    void api("admin")
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setMessage(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  async function save(path: string, value: unknown) {
    setMessage("");
    try {
      await api(`admin/${path}`, value);
      setMessage("Saved.");
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    }
  }
  if (!data)
    return (
      <>
        <p role="status">Opening administration…</p>
        {message && <p role="alert">{message}</p>}
      </>
    );
  if (!data.authenticated)
    return (
      <div className="admin-page">
        <span className="k-label">Kairos · private administration</span>
        <h1 style={{ fontSize: 65, margin: "25px 0" }}>Welcome back.</h1>
        <p style={{ marginBottom: 30 }}>
          Sign in with your administrator account.
        </p>
        <form
          className="k-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setMessage("");
            try {
              await api(
                "admin/login",
                Object.fromEntries(new FormData(e.currentTarget)),
              );
              await load();
            } catch (error) {
              setMessage((error as Error).message);
            }
          }}
        >
          <label>
            Email
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button className="k-button primary">Sign in ↗</button>
          <p role="alert">{message}</p>
        </form>
        <p className="fine-print" style={{ marginTop: 30 }}>
          Account setup instructions are in the admin guide. There is no public
          registration.
        </p>
      </div>
    );
  return (
    <div className="admin-page">
      <div className="admin-top">
        <div>
          <span className="k-label">Kairos · private administration</span>
          <h1 style={{ fontSize: 60 }}>The considered details.</h1>
          <p>
            {data.user} · {data.provider} mode
          </p>
        </div>
        <button
          className="text-button"
          onClick={async () => {
            await api("admin/logout", {});
            await load();
          }}
        >
          Sign out
        </button>
      </div>
      <div
        className="admin-tabs"
        role="group"
        aria-label="Administration sections"
      >
        {[
          "content",
          "products",
          "inventory",
          "orders",
          "reservations",
          "inquiries",
          "outbox",
          "audit",
        ].map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              setTab(t);
              setMessage("");
            }}
          >
            {title(t)}
          </button>
        ))}
      </div>
      {/* Site copy, café menu, house features, and image upload. */}
      {tab === "content" && (
        <>
          <p>
            Changes publish immediately. Image fields accept local upload paths
            or Shopify CDN URLs. Product mappings are the product tags matched
            to quiz choice IDs.
          </p>
          <div className="admin-upload">
            <label>
              Upload an image (JPEG, PNG, WebP · up to 5 MB)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const form = new FormData();
                  form.set("image", file);
                  try {
                    const r = await fetch("/api/admin/upload", {
                      method: "POST",
                      body: form,
                    });
                    const v = await r.json();
                    if (!r.ok) throw new Error(v.error);
                    setUpload(v.url);
                  } catch (error) {
                    setMessage((error as Error).message);
                  }
                }}
              />
            </label>
            {upload && (
              <p>
                Uploaded path: <code>{upload}</code> — paste into the image
                field below.
              </p>
            )}
          </div>
          {data.content.map((c) =>
            c.key === "fragranceFeatures" ? (
              <FragranceFeatureEditor
                key={`${c.key}-${c.version}`}
                value={JSON.parse(c.value)}
                save={(value) =>
                  save("content", { key: c.key, value, version: c.version })
                }
              />
            ) : (
              <details key={`${c.key}-${c.version}`}>
                <summary>{title(c.key)}</summary>
                <Editor
                  label={c.key}
                  value={
                    c.key === "menu"
                      ? (JSON.parse(c.value) as MenuEntry[]).map((entry) => ({
                          ...entry,
                          category: menuCategory(entry),
                        }))
                      : JSON.parse(c.value)
                  }
                  save={(value) =>
                    save("content", { key: c.key, value, version: c.version })
                  }
                />
              </details>
            ),
          )}
        </>
      )}
      {/* Product details, prices, variants, and images. */}
      {tab === "products" &&
        (data.provider === "shopify" ? (
          <p className="notice">
            Shopify is the source of truth. Manage products, prices, variants,
            images, and inventory in Shopify. Use tags for quiz mappings: green
            / woody / floral, matcha / hojicha / jasmine, calm / warm /
            uplifted, daily / evening / occasion, soft / intense, fresh / smoky.
          </p>
        ) : (
          <>
            <p>
              Prices are integer cents. Product and variant IDs must be unique.
              Stripe Price IDs must match the configured amounts and currency.
              Retire a selection by making its variants unavailable.
            </p>
            {data.products.map((p) => (
              <details key={p.id}>
                <summary>{p.name}</summary>
                <Editor
                  label={p.name}
                  value={
                    {
                      ...p,
                      variants: p.variants.map((v) => ({
                        ...v,
                        stripePrice: v.stripePrice ?? "",
                      })),
                    } as unknown as Value
                  }
                  save={(v) => save("product", v)}
                />
              </details>
            ))}
            <details>
              <summary>Add a product</summary>
              <Editor
                label="New product"
                value={newProduct as unknown as Value}
                save={(v) => save("product", v)}
              />
            </details>
          </>
        ))}
      {/* Stock controls for the local catalog. */}
      {tab === "inventory" &&
        (data.provider === "shopify" ? (
          <p>Manage inventory in Shopify.</p>
        ) : (
          <>
            <Table rows={data.inventory} />
            {data.inventory.map((row) => (
              <form
                key={row.variant_id}
                className="admin-actions"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  void save("inventory", {
                    variantId: row.variant_id,
                    stock: Number(f.get("stock")),
                  });
                }}
              >
                <label>
                  {row.variant_id}
                  <input
                    name="stock"
                    type="number"
                    min={Number(row.reserved)}
                    defaultValue={Number(row.stock)}
                    required
                  />
                </label>
                <button className="k-button">Set stock</button>
                <p>Held: {row.reserved}</p>
              </form>
            ))}
          </>
        ))}
      {/* Read-only order records. */}
      {tab === "orders" && (
        <>
          <p>
            Payment status is set by verified webhooks. Refunds are performed in
            the Stripe dashboard; never mark an unpaid order as paid here.
          </p>
          <Table rows={data.orders} />
        </>
      )}
      {/* Manage bookings and schedule slots. */}
      {tab === "reservations" && (
        <>
          <p>
            Enable reservations under Content → Flags only after approving the
            service. Enter times in your local timezone; they are stored in UTC
            and shown to guests in New York time.
          </p>
          <Table rows={data.reservations} />
          {data.reservations
            .filter((r) => r.status === "confirmed")
            .map((r) => (
              <div key={r.id} className="admin-actions">
                <span>
                  {r.name} · {r.title}
                </span>
                <button
                  className="k-button"
                  onClick={() => void save("reservation/cancel", { id: r.id })}
                >
                  Cancel reservation
                </button>
              </div>
            ))}
          <h2 style={{ marginTop: 40 }}>Availability</h2>
          <Table rows={data.slots} />
          {[
            ...data.slots,
            { id: "", title: "", starts: "", capacity: 4, enabled: 0 },
          ].map((slot, i) => (
            <form
              key={String(slot.id) || i}
              className="admin-editor admin-new-slot"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void save("slot", {
                  ...(slot.id ? { id: slot.id } : {}),
                  title: f.get("title"),
                  starts: new Date(String(f.get("starts"))).toISOString(),
                  capacity: Number(f.get("capacity")),
                  enabled: f.get("enabled") === "on",
                });
              }}
            >
              <label>
                Experience title
                <input
                  name="title"
                  defaultValue={String(slot.title)}
                  required
                />
              </label>
              <label>
                Date and time
                <input
                  name="starts"
                  type="datetime-local"
                  defaultValue={
                    slot.starts
                      ? new Date(
                          Number(new Date(String(slot.starts))) -
                            new Date(String(slot.starts)).getTimezoneOffset() *
                              60000,
                        )
                          .toISOString()
                          .slice(0, 16)
                      : ""
                  }
                  required
                />
              </label>
              <label>
                Capacity
                <input
                  name="capacity"
                  type="number"
                  min={1}
                  max={200}
                  defaultValue={Number(slot.capacity)}
                  required
                />
              </label>
              <label className="check-field">
                <input
                  type="checkbox"
                  name="enabled"
                  defaultChecked={Boolean(slot.enabled)}
                />{" "}
                Enabled
              </label>
              <button className="k-button primary">
                {slot.id ? "Update time" : "Add approved time"}
              </button>
            </form>
          ))}
        </>
      )}
      {/* Contact messages. */}
      {tab === "inquiries" && <Table rows={data.inquiries} />}{" "}
      {/* Email delivery queue. */}
      {tab === "outbox" && (
        <>
          <p>
            Confirmations are queued transactionally. Configure the email
            provider and scheduled worker before opening reservations or paid
            checkout.
          </p>
          <Table rows={data.outbox} />
        </>
      )}{" "}
      {/* History of administrative changes. */}
      {tab === "audit" && <Table rows={data.audit} />}
      {message && (
        <div className="admin-status" role="status">
          {message}
        </div>
      )}
    </div>
  );
}
