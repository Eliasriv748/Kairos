"use client";
import Link from "next/link";
import Image from "next/image";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import type { CartView } from "@/lib/commerce";
import { money, productPrice, type Item } from "@/lib/catalog";
import { defaultSettings, type SiteSettings } from "@/lib/content";
export async function api(path: string, body?: unknown) {
  const response = await fetch(
    `/api/${path}`,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const value = await response.json();
  if (!response.ok) throw new Error(value.error ?? "Please try again.");
  return value;
}
const CartContext = createContext({ count: 0, refresh: async () => {} });
export function StoreShell({
  children,
  settings = defaultSettings,
}: {
  children: React.ReactNode;
  settings?: SiteSettings;
}) {
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // Site-wide navigation. Edit labels and paths here.
  const navigation = [
    ["/shop", "Shop all"],
    ["/fragrance", "Fragrance"],
    ["/matcha", "Cafe"],
    ["/about", "Our story"],
  ];
  // Page palettes live in app/styles/interiors.css and app/styles/shopping.css.
  const roomTheme = /^\/(fragrance|discovery)(?:\/|$)/.test(pathname)
    ? " theme-fragrance"
    : pathname === "/about"
      ? " theme-about"
      : /^(?:\/$|\/(?:shop|collections|matcha|products|cart|checkout|order)(?:\/|$))/.test(
            pathname,
          )
        ? " theme-shop"
        : "";
  const refresh = useCallback(async () => {
    try {
      const cart: CartView = await api("cart");
      setCount(cart.lines.reduce((n, l) => n + l.quantity, 0));
    } catch {
      /* The bag page provides a recoverable service error. */
    }
  }, []);
  useEffect(() => {
    let active = true;
    void api("cart")
      .then((cart: CartView) => {
        if (active) setCount(cart.lines.reduce((n, l) => n + l.quantity, 0));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return (
    <CartContext value={{ count, refresh }}>
      <div
        className={`kairos storefront${roomTheme}${pathname === "/" ? " storefront-home" : ""}`}
      >
        {/* Announcement and navigation shared by the public pages. */}
        <div className="storefront-top">
          <div className="announcement">
            {settings.announcement}{" "}
            <span>
              {settings.city} · {settings.opening}
            </span>
          </div>
          <header
            className="k-header"
            onKeyDown={(event) => {
              if (open && event.key === "Escape") {
                setOpen(false);
                event.currentTarget
                  .querySelector<HTMLButtonElement>(".k-menu")
                  ?.focus();
              }
            }}
          >
            <Link
              className="k-wordmark"
              href="/"
              aria-label="Kairos home"
              onClick={() => setOpen(false)}
            >
              KAIROS
            </Link>
            <button
              className="k-menu"
              aria-expanded={open}
              aria-controls="k-navigation"
              onClick={() => setOpen(!open)}
            >
              {open ? "Close −" : "Menu +"}
            </button>
            <nav
              id="k-navigation"
              className={open ? "is-open" : ""}
              aria-label="Main navigation"
            >
              {navigation.map(([href, name]) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={
                    pathname === href ||
                    (href !== "/shop" && pathname.startsWith(href + "/"))
                      ? "page"
                      : undefined
                  }
                  onClick={() => setOpen(false)}
                >
                  {name}
                </Link>
              ))}
            </nav>
            <Link className="k-bag" href="/cart" onClick={() => setOpen(false)}>
              Bag{" "}
              <span aria-label={`${count} items`}>
                {count.toString().padStart(2, "0")}
              </span>
            </Link>
          </header>
        </div>
        {children}
        {/* Site-wide footer. Store address and opening details come from Settings. */}
        <footer className="k-footer">
          <div className="footer-intro">
            <Link href="/" className="footer-logo">
              KAIROS
            </Link>
            <p>
              Tea. Fragrance.
              <br />A little more presence.
            </p>
            <span>
              {settings.address}
              <br />
              {settings.city}
              <br />
              {settings.opening}
            </span>
          </div>
          {/* Footer navigation groups. Edit these links independently of the header. */}
          <div className="footer-links">
            <div>
              <span className="k-label">Explore</span>
              <Link href="/shop">Shop all</Link>
              <Link href="/fragrance">Fragrance</Link>
              <Link href="/matcha">Cafe</Link>
              <Link href="/discovery">Find your scent</Link>
            </div>
            <div>
              <span className="k-label">Come closer</span>
              <Link href="/about">Our story</Link>
              <Link href="/reservations">Reservations</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/faq">Questions & answers</Link>
            </div>
            <div>
              <span className="k-label">The details</span>
              {["shipping", "returns", "privacy", "terms"].map((p) => (
                <Link key={p} href={`/${p}`}>
                  {p[0].toUpperCase() + p.slice(1)}
                </Link>
              ))}
              <a href="/assets/kairos-mark.svg" download>
                Our mark
              </a>
            </div>
          </div>
          {/* Copyright and back-to-top link. */}
          <div className="footer-bottomline">
            <span>© {new Date().getFullYear()} Kairos</span>
            <span>A meaningful moment, in your own time.</span>
            <a href="#main">Back to top</a>
          </div>
        </footer>
      </div>
    </CartContext>
  );
}
// Shared image and placeholder treatment. Product and editorial photos are set in the catalog or admin.
export function ImageSlot({
  src,
  alt,
  priority = false,
  className = "",
  focus = "center",
  sizes = "(max-width:760px) 100vw, 50vw",
}: {
  src: string;
  alt: string;
  priority?: boolean;
  className?: string;
  focus?: "top" | "center" | "bottom";
  sizes?: string;
}) {
  return (
    <div className={`k-image ${className}`}>
      {src.includes("placeholder") ? (
        <div className="image-placeholder">
          <span className="placeholder-cross" aria-hidden="true">
            +
          </span>
          <span>Image to come</span>
          <small>Selected with intention.</small>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          style={focus === "center" ? undefined : { objectPosition: focus }}
          priority={priority}
        />
      )}
    </div>
  );
}
// Product tiles show the brand, starting price, name, and notes.
export function ProductCard({
  product,
  editorial = false,
}: {
  product: Item;
  editorial?: boolean;
}) {
  const price = productPrice(product);
  const available = product.variants.some((variant) => variant.available);
  const hasPriceRange =
    price &&
    product.variants.some(
      (variant) =>
        variant.available &&
        variant.currency === price.currency &&
        variant.price > price.price,
    );

  return (
    <Link className="k-product" href={`/products/${product.slug}`}>
      <div className="product-frame">
        <ImageSlot
          className={
            product.image.includes("placeholder")
              ? "product-image-pending"
              : undefined
          }
          src={product.image}
          alt=""
          sizes={editorial ? "(max-width: 760px) 48vw, 32vw" : undefined}
        />
        {!available && !product.demo && (
          <span className="product-badge">Sold out</span>
        )}
      </div>
      <div className="product-meta">
        <span className="k-label">{product.brand}</span>
        {price && (
          <span>
            {hasPriceRange && "From "}
            {money(price.price, price.currency)}
            {product.demo && " · demo"}
          </span>
        )}
      </div>
      <h3>{product.name}</h3>
      {product.notes.length > 0 && <p>{product.notes.join(" · ")}</p>}
    </Link>
  );
}
// Shop All and take-home tea filters, sorting, and results.
export function CatalogGrid({
  products,
  category,
}: {
  products: Item[];
  category?: string;
}) {
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState("all");
  const [sort, setSort] = useState("curated");
  const [inStock, setInStock] = useState(false);
  const collection = category
    ? products.filter((product) => product.category === category)
    : products;
  const families = [...new Set(collection.map((p) => p.family))];
  const filtered = collection
    .filter(
      (p) =>
        (family === "all" || p.family === family) &&
        (!inStock || p.variants.some((v) => v.available)) &&
        `${p.name} ${p.brand} ${p.notes.join(" ")}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "low"
        ? (productPrice(a)?.price ?? 0) - (productPrice(b)?.price ?? 0)
        : sort === "high"
          ? (productPrice(b)?.price ?? 0) - (productPrice(a)?.price ?? 0)
          : 0,
    );
  return (
    <>
      <div className="catalog-tools">
        <label className="search-field">
          Search the collection
          <input
            type="search"
            placeholder="Product, brand, or note"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          Scent / tea family
          <select value={family} onChange={(e) => setFamily(e.target.value)}>
            <option value="all">All families</option>
            {families.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>
        <label>
          Arrange by
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="curated">The curated edit</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
        <label className="check-field">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => setInStock(e.target.checked)}
          />{" "}
          Available only
        </label>
      </div>
      <p className="result-count" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "product" : "products"}
      </p>
      {filtered.length ? (
        <div className="k-product-grid">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>
            {collection.length ? "No matching products" : "No products yet"}
          </h2>
          {collection.length > 0 && (
            <button
              className="k-button"
              onClick={() => {
                setQuery("");
                setFamily("all");
                setInStock(false);
                setSort("curated");
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      )}
    </>
  );
}
// Product-page size, quantity, and Add to bag controls.
export function ProductPurchase({ product }: { product: Item }) {
  const [variantId, setVariantId] = useState(
    product.variants.find((variant) => variant.available)?.id ??
      product.variants[0]?.id ??
      "",
  );
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const { refresh } = useContext(CartContext);
  const v = product.variants.find((v) => v.id === variantId);
  async function add() {
    setBusy(true);
    setMessage("");
    try {
      const cart: CartView = await api("cart");
      const existing =
        cart.lines.find((l) => l.variantId === variantId)?.quantity ?? 0;
      await api("cart", {
        variantId,
        quantity: Math.min(20, existing + quantity),
      });
      await refresh();
      setMessage("Added to your bag.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="purchase">
      <p className="price">
        {v && money(v.price, v.currency)}
        {product.demo && <small>Illustrative price · demo only</small>}
      </p>
      <label>
        Choose your size
        <select
          value={variantId}
          onChange={(e) => setVariantId(e.target.value)}
        >
          {product.variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
              {!v.available && " · unavailable"}
            </option>
          ))}
        </select>
      </label>
      <label>
        Quantity
        <select
          value={quantity}
          onChange={(e) => setQuantity(Number(e.target.value))}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <button
        className="k-button primary"
        disabled={busy || !v?.available}
        onClick={add}
      >
        {busy
          ? "Adding…"
          : v?.available
            ? "Add to bag"
            : "Currently unavailable"}
      </button>
      <p className="purchase-feedback" role="status">
        {message}
        {message === "Added to your bag." && (
          <>
            {" "}
            <Link href="/cart">View bag</Link>
          </>
        )}
      </p>
    </div>
  );
}
// Shopping bag display, quantity updates, and checkout handoff.
export function Bag() {
  const [cart, setCart] = useState<CartView | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [discount, setDiscount] = useState("");
  const { refresh } = useContext(CartContext);
  const load = useCallback(() => {
    api("cart")
      .then((value) => {
        setCart(value);
        setError("");
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    let active = true;
    void api("cart")
      .then((value) => {
        if (active) setCart(value);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  async function update(id: string, quantity: number, code?: string) {
    setBusy(true);
    setError("");
    try {
      setCart(
        await api("cart", {
          variantId: id,
          quantity,
          ...(code === undefined ? {} : { discount: code }),
        }),
      );
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function pay() {
    setBusy(true);
    setError("");
    try {
      const result = await api("checkout", {});
      window.location.assign(result.url);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <>
      <div role="alert">
        {error && (
          <p className="notice">
            {error} <button onClick={load}>Try again</button>
          </p>
        )}
      </div>
      {!cart ? (
        <p role="status">Gathering your selections…</p>
      ) : !cart.lines.length ? (
        <div className="empty-state">
          <h2>A moment waiting to happen.</h2>
          <p>Your bag is empty.</p>
          <Link className="k-button primary" href="/shop">
            Explore the collection ↗
          </Link>
        </div>
      ) : (
        <div className="bag-layout">
          <div>
            {cart.notice && <p className="notice">{cart.notice}</p>}
            {cart.lines.map((l) => (
              <article className="bag-line" key={l.variantId}>
                <Link href={`/products/${l.product.slug}`}>
                  <ImageSlot src={l.product.image} alt={l.product.name} />
                </Link>
                <div>
                  <span className="k-label">{l.product.brand}</span>
                  <Link href={`/products/${l.product.slug}`}>
                    <h2>{l.product.name}</h2>
                  </Link>
                  <p>{l.variant.name}</p>
                  <p>
                    {money(l.variant.price, l.variant.currency)}
                    {l.product.demo && " · demo"}
                  </p>
                  {!l.variant.available && (
                    <p className="notice">Currently unavailable</p>
                  )}
                  <label>
                    Quantity
                    <select
                      aria-label={`Quantity for ${l.product.name}`}
                      disabled={busy}
                      value={l.quantity}
                      onChange={(e) =>
                        void update(l.variantId, Number(e.target.value))
                      }
                    >
                      {Array.from({ length: 20 }, (_, n) => (
                        <option key={n + 1}>{n + 1}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="text-button"
                    disabled={busy}
                    onClick={() => void update(l.variantId, 0)}
                  >
                    Remove {l.product.name}
                  </button>
                </div>
                <span>
                  {money(l.quantity * l.variant.price, l.variant.currency)}
                </span>
              </article>
            ))}
          </div>
          <aside className="bag-summary">
            <span className="k-label">Your considered selection</span>
            <h2>Order summary</h2>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{money(cart.total, cart.currency)}</span>
            </div>
            <p>
              Shipping, applicable taxes, and discounts are calculated at hosted
              checkout.
            </p>
            {cart.provider === "shopify" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void update(
                    cart.lines[0].variantId,
                    cart.lines[0].quantity,
                    discount,
                  );
                }}
              >
                <label>
                  Discount code
                  <input
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    maxLength={80}
                  />
                </label>
                <button className="k-button" disabled={busy}>
                  Apply code
                </button>
                {cart.discount && <p>Applied: {cart.discount}</p>}
              </form>
            )}
            <button className="k-button primary" disabled={busy} onClick={pay}>
              {busy
                ? "Preparing checkout…"
                : cart.provider === "demo"
                  ? "Explore demo checkout ↗"
                  : "Continue to secure checkout ↗"}
            </button>
            <p className="fine-print">
              {cart.provider === "demo"
                ? "Demo mode. No payment information is collected and no order is placed."
                : "Your selections and availability are checked again before payment."}
            </p>
          </aside>
        </div>
      )}
    </>
  );
}
