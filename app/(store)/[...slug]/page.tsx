import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { content, db } from "@/lib/db";
import {
  catalog,
  collections,
  collectionProducts,
  getCart,
} from "@/lib/commerce";
import { env } from "@/lib/env";
import { availableSlots } from "@/lib/reservations";
import { quizQuestions, type Brand } from "@/lib/catalog";
import type {
  AboutContent,
  Flags,
  MenuEntry,
  FutureSection,
  SiteSettings,
  HomeContent,
} from "@/lib/content";
import {
  ImageSlot,
  CatalogGrid,
  ProductPurchase,
  Bag,
} from "@/components/store";
import {
  Quiz,
  ContactForm,
  ReservationForm,
  CancelReservation,
} from "@/components/experiences";
type Props = { params: Promise<{ slug: string[] }> };
const titles: Record<string, string> = {
  matcha: "The tea ritual",
  "matcha/menu": "A cup, considered",
  "matcha/products": "The tea collection",
  fragrance: "The fragrance ritual",
  "fragrance/brands": "The houses",
  "fragrance/products": "The fragrance collection",
  shop: "The considered collection",
  about: "Our story",
  cart: "Your bag",
  checkout: "Your next moment",
  discovery: "Find your scent",
  reservations: "Make time",
  "reservations/cancel": "Manage your moment",
  contact: "A conversation begins",
  faq: "A little clarity",
  shipping: "Shipping",
  returns: "Returns",
  privacy: "Privacy",
  terms: "Terms",
  "order/success": "Your order",
  "order/cancelled": "A moment on hold",
};
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = (await params).slug.join("/");
  const product = path.startsWith("products/")
    ? (await catalog()).find((p) => p.slug === path.slice(9))
    : undefined;
  const brand = path.startsWith("fragrance/brands/")
    ? content<Brand[]>("brands").find((b) => b.slug === path.split("/")[2])
    : undefined;
  const section = content<FutureSection[]>("sections").find(
    (s) => s.enabled && s.slug === path,
  );
  return {
    title:
      product?.name ??
      brand?.name ??
      section?.title ??
      titles[path] ??
      "The Kairos collection",
    alternates: { canonical: `/${path}` },
    description:
      product?.description ??
      brand?.subtitle ??
      section?.seoDescription ??
      "Explore Japanese-inspired tea, niche fragrance, and considered rituals at Kairos.",
    ...(/^(cart|checkout|order|reservations\/cancel)/.test(path)
      ? { robots: { index: false, follow: false } }
      : {}),
  };
}
function Intro({
  eyebrow,
  title,
  copy,
}: {
  eyebrow: string;
  title: string;
  copy?: string;
}) {
  return (
    <div className="page-intro">
      <span className="k-label">{eyebrow}</span>
      <h1>{title}</h1>
      {copy && <p>{copy}</p>}
    </div>
  );
}
export default async function Page({ params }: Props) {
  const segments = (await params).slug;
  const path = segments.join("/");
  const provider = env().COMMERCE_PROVIDER;
  if (path === "matcha" || path === "fragrance") {
    const tea = path === "matcha";
    return (
      <main id="main">
        <section className={`landing-hero ${tea ? "" : "scent-landing"}`}>
          <div>
            <span className="k-label">
              {tea
                ? "01 / The taste of presence"
                : "02 / The memory of a moment"}
            </span>
            <h1>
              {tea ? (
                <>
                  The everyday,
                  <br />
                  <em>made ritual.</em>
                </>
              ) : (
                <>
                  A feeling,
                  <br />
                  <em>held in scent.</em>
                </>
              )}
            </h1>
            <p>
              {tea
                ? "A small gesture of attention. A bowl of matcha, thoughtfully prepared. Discover the tea side of Kairos."
                : "Tea-inspired compositions and independent points of view. A collection to explore slowly, one story at a time."}
            </p>
            <Link className="k-button primary" href={`/${path}/products`}>
              {tea ? "Explore the tea collection" : "Explore fragrance"} ↗
            </Link>
            <Link
              className="k-link"
              href={tea ? "/matcha/menu" : "/fragrance/brands"}
            >
              {tea ? "View the tea menu" : "Meet the houses"} ↗
            </Link>
          </div>
          <ImageSlot
            src={content<HomeContent>("home")[tea ? "teaImage" : "scentImage"]}
            alt={tea ? "Matcha and a bamboo whisk" : "Fragrance image slot"}
            priority
          />
        </section>
        <section className="k-section">
          <div className="section-top">
            <div>
              <span className="k-label">
                {tea ? "The tea edit" : "The fragrance edit"}
              </span>
              <h2>
                {tea ? (
                  <>
                    A slower kind of <em>discovery.</em>
                  </>
                ) : (
                  <>
                    Compositions with <em>character.</em>
                  </>
                )}
              </h2>
            </div>
          </div>
          <CatalogGrid
            products={(await catalog()).filter(
              (p) => p.category === (tea ? "matcha" : "fragrance"),
            )}
          />
        </section>
        <section className="quiet-note">
          <span className="k-label">
            {tea ? "In good company" : "Begin with yourself"}
          </span>
          <h2>
            {tea
              ? "From cup to composition."
              : "There is no single right scent."}
          </h2>
          <p>
            {tea
              ? "Follow the notes of tea into our fragrance collection."
              : "A few instincts can open a new direction. Let our discovery guide introduce you."}
          </p>
          <Link className="k-link" href={tea ? "/fragrance" : "/discovery"}>
            {tea ? "Discover fragrance" : "Find your scent"} ↗
          </Link>
        </section>
      </main>
    );
  }
  if (
    ["shop", "matcha/products", "fragrance/products"].includes(path) ||
    segments[0] === "collections"
  ) {
    const items =
      segments[0] === "collections" && provider === "shopify"
        ? await collectionProducts(segments[1])
        : await catalog();
    return (
      <main id="main" className="k-page">
        <Intro
          eyebrow="The Kairos edit"
          title={titles[path] ?? "A curated collection"}
          copy={
            items.some((p) => p.demo)
              ? "Explore a sample catalog. These products and prices are demo data; no real payment can be made."
              : "Thoughtfully chosen. Ready to discover at your own pace."
          }
        />
        {path === "shop" && provider === "shopify" && (
          <nav className="collection-nav" aria-label="Shopify collections">
            {(await collections()).map((c) => (
              <Link
                className="k-link"
                key={c.id}
                href={`/collections/${c.handle}`}
              >
                {c.title} ↗
              </Link>
            ))}
          </nav>
        )}
        <CatalogGrid
          products={items}
          category={
            path.startsWith("matcha")
              ? "matcha"
              : path.startsWith("fragrance")
                ? "fragrance"
                : undefined
          }
        />
      </main>
    );
  }
  if (path === "matcha/menu")
    return (
      <main id="main" className="k-page">
        <Intro
          eyebrow="At the tea counter"
          title="A cup, considered."
          copy="Sample menu. Final offerings, ingredients, allergens, and prices will be confirmed before opening."
        />
        <div className="tea-menu">
          {content<MenuEntry[]>("menu").map((entry, i) => (
            <article key={i}>
              <div>
                <h2>{entry.name}</h2>
                <p>{entry.detail}</p>
              </div>
              <span>{entry.price}</span>
            </article>
          ))}
        </div>
        <p className="notice">
          Please ask our team about ingredients and allergens before ordering.
        </p>
        <Link className="k-link" href="/matcha/products">
          Explore tea to take home ↗
        </Link>
      </main>
    );
  if (path === "fragrance/brands")
    return (
      <main id="main" className="k-page">
        <Intro
          eyebrow="Distinct voices. A shared table."
          title="The houses."
          copy="An editorial place for each maker. Sample houses below are fictional studies, not announced partnerships."
        />
        <div className="brand-table">
          {content<Brand[]>("brands").map((b, i) => (
            <Link
              className="brand-place"
              key={b.slug}
              href={`/fragrance/brands/${b.slug}`}
            >
              <span className="k-label">
                {String(i + 1).padStart(2, "0")} /{" "}
                {b.demo ? "Fictional house" : "Independent perspective"}
              </span>
              <div className="brand-plate">
                <span>{b.name}</span>
              </div>
              <h2>{b.subtitle}</h2>
              <span className="k-link">Meet {b.name} ↗</span>
            </Link>
          ))}
        </div>
      </main>
    );
  if (
    segments[0] === "fragrance" &&
    segments[1] === "brands" &&
    segments.length === 3
  ) {
    const b = content<Brand[]>("brands").find((b) => b.slug === segments[2]);
    if (!b) notFound();
    return (
      <main id="main">
        <section className="landing-hero">
          <div>
            <span className="k-label">
              {b.demo
                ? "Fictional house · editorial study"
                : "The Kairos houses"}
            </span>
            <h1>{b.name}</h1>
            <h2>
              <em>{b.subtitle}</em>
            </h2>
            <p>{b.story}</p>
          </div>
          <ImageSlot src={b.image} alt={`${b.name} editorial image`} />
        </section>
        <section className="k-section">
          <div className="section-top">
            <h2>The compositions.</h2>
          </div>
          <CatalogGrid
            products={(await catalog()).filter((p) => p.brand === b.name)}
          />
        </section>
      </main>
    );
  }
  if (segments[0] === "products" && segments.length === 2) {
    const product = (await catalog()).find((p) => p.slug === segments[1]);
    if (!product) notFound();
    return (
      <main
        id="main"
        className="k-page"
        data-product-category={product.category}
      >
        <nav aria-label="Breadcrumb" className="breadcrumb">
          <Link href="/shop">Collection</Link>
          <span>/</span>
          <Link href={`/${product.category}/products`}>{product.category}</Link>
          <span>/</span>
          <span>{product.name}</span>
        </nav>
        <section className="product-detail">
          <ImageSlot src={product.image} alt={product.name} priority />
          <div>
            <span className="k-label">
              {product.brand}
              {product.demo && " · fictional demo selection"}
            </span>
            <h1>{product.name}</h1>
            <p>{product.description}</p>
            <div className="notes">
              {product.notes.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
            <ProductPurchase product={product} />
            <details>
              <summary>The considered details</summary>
              <p>
                {product.category === "matcha"
                  ? "Store tea sealed, cool, and dry. Final provenance, preparation, ingredients, and allergens will be supplied with the approved catalog."
                  : "External use only. Final ingredient disclosures, concentration, shipping eligibility, and safety information must accompany the approved product."}
              </p>
            </details>
            <details>
              <summary>Shipping & returns</summary>
              <p>
                <Link href="/shipping">Shipping details ↗</Link>
                <br />
                <Link href="/returns">Returns details ↗</Link>
              </p>
            </details>
          </div>
        </section>
        {!product.demo && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Product",
                name: product.name,
                description: product.description,
                brand: { "@type": "Brand", name: product.brand },
                offers: product.variants.map((v) => ({
                  "@type": "Offer",
                  url: `${env().SITE_URL}/products/${product.slug}`,
                  price: (v.price / 100).toFixed(2),
                  priceCurrency: v.currency,
                  availability: `https://schema.org/${v.available ? "InStock" : "OutOfStock"}`,
                })),
              }).replace(/</g, "\\u003c"),
            }}
          />
        )}
      </main>
    );
  }
  if (path === "about") {
    const about = content<AboutContent>("about");
    return (
      <main id="main">
        <section className="landing-hero about-hero">
          <div>
            <span className="k-label">The story of Kairos</span>
            <h1>{about.title}</h1>
            {about.body.split("\n\n").map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <Link className="k-link" href="/contact">
              Begin a conversation ↗
            </Link>
          </div>
          <ImageSlot
            src={about.image}
            alt="Atmosphere study for the future Kairos boutique"
            priority
          />
        </section>
        <div className="quiet-note">
          <span className="k-label">An atmosphere study</span>
          <p>
            The imagery imagines a feeling. Our actual space, opening date, and
            future experiences will be announced when ready.
          </p>
        </div>
      </main>
    );
  }
  if (path === "discovery")
    return (
      <main id="main" className="k-page discovery-page">
        <Intro
          eyebrow="A personal introduction"
          title="Find your scent."
          copy="Six small choices. A new way into fragrance. Take your time."
        />
        <Quiz
          products={await catalog()}
          questions={content<typeof quizQuestions>("quiz")}
        />
      </main>
    );
  if (path === "cart")
    return (
      <main id="main" className="k-page">
        <Intro eyebrow="A considered selection" title="Your bag." />
        <Bag />
      </main>
    );
  if (path === "checkout")
    return (
      <main id="main" className="k-page">
        <Intro
          eyebrow={
            provider === "demo"
              ? "Demo checkout · no payment"
              : "Secure hosted checkout"
          }
          title={
            provider === "demo"
              ? "A preview, beautifully simple."
              : "Your next moment."
          }
          copy={
            provider === "demo"
              ? "You have reached the end of the sample shopping experience. No payment has been taken and no order has been placed. Your bag is saved."
              : "Return to your bag to verify your selections and continue to the payment provider."
          }
        />
        <div className="checkout-placeholder">
          <span className="k-label">
            {provider === "demo"
              ? "Payment is intentionally unavailable in demo mode"
              : "Your payment details stay with the checkout provider"}
          </span>
          <Link className="k-button primary" href="/cart">
            Return to your bag ↗
          </Link>
          <Link className="k-link" href="/shop">
            Keep discovering ↗
          </Link>
        </div>
      </main>
    );
  if (path === "order/success") {
    const cart = await getCart();
    const order = cart
      ? (db()
          .prepare(
            "SELECT id,status FROM orders WHERE cart_id=? ORDER BY created DESC LIMIT 1",
          )
          .get(cart.id) as { id: string; status: string } | undefined)
      : undefined;
    const paid = order?.status === "paid";
    const failed = order && ["failed", "expired"].includes(order.status);
    return (
      <main id="main" className="k-page">
        <Intro
          eyebrow="Order status"
          title={
            paid
              ? "A moment to look forward to."
              : failed
                ? "Your payment wasn’t completed."
                : "We’re confirming your moment."
          }
          copy={
            paid
              ? `Payment is confirmed for order ${order.id}. A confirmation has been queued for email delivery.`
              : failed
                ? "This checkout failed or expired. Your bag is saved, and you can review it before trying again."
                : "A return from checkout is not payment confirmation. We will confirm your order after the payment provider verifies it. Delayed payments may take longer."
          }
        />
        <Link href="/order/success" className="k-button">
          Refresh status
        </Link>
        <Link href="/contact" className="k-link">
          Need a hand? ↗
        </Link>
        {failed && (
          <Link href="/cart" className="k-button primary">
            Return to your bag ↗
          </Link>
        )}
      </main>
    );
  }
  if (path === "order/cancelled")
    return (
      <main id="main" className="k-page">
        <Intro
          eyebrow="Checkout interrupted"
          title="Take your time."
          copy="Your bag is saved. If you left a hosted checkout, you can return to it from your bag. Payment and inventory holds follow the provider’s session status."
        />
        <Link href="/cart" className="k-button primary">
          Return to your bag ↗
        </Link>
      </main>
    );
  if (path === "reservations") {
    const flags = content<Flags>("flags");
    const slots = availableSlots();
    return (
      <main id="main" className="k-page">
        <Intro
          eyebrow="Time together"
          title="Make time."
          copy="Future gatherings begin with a little space in the day."
        />
        {flags.reservations && slots.length ? (
          <ReservationForm slots={slots} />
        ) : (
          <div className="empty-state">
            <span className="k-label">Not yet open for booking</span>
            <h2>Good things take their time.</h2>
            <p>
              There are no announced reservation dates or tea ceremony
              schedules. We will share approved experiences here when they are
              ready.
            </p>
            <Link href="/contact" className="k-link">
              Stay in conversation ↗
            </Link>
          </div>
        )}
      </main>
    );
  }
  if (path === "reservations/cancel")
    return (
      <main id="main" className="k-page">
        <Intro eyebrow="Your reservation" title="Manage your moment." />
        <Suspense fallback={<p>Loading reservation…</p>}>
          <CancelReservation />
        </Suspense>
      </main>
    );
  if (path === "contact")
    return (
      <main id="main" className="k-page">
        <Intro
          eyebrow="A note to Kairos"
          title="A conversation begins."
          copy="A question, a connection, or a thought to share. We would like to hear from you."
        />
        <div className="contact-layout">
          <div>
            <span className="k-label">New York City</span>
            <h2>
              A new chapter,
              <br />
              <em>taking shape.</em>
            </h2>
            <p>
              {content<SiteSettings>("settings").address}
              <br />
              {content<SiteSettings>("settings").hours}
              <br />
              {content<SiteSettings>("settings").opening}
            </p>
            <Link className="k-link" href="/faq">
              A few answers ↗
            </Link>
          </div>
          <ContactForm />
        </div>
      </main>
    );
  if (path === "faq")
    return (
      <main id="main" className="k-page prose-page">
        <Intro eyebrow="Questions & answers" title="A little clarity." />
        {content<{ question: string; answer: string }[]>("faq").map(
          ({ question: q, answer: a }) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ),
        )}
        <Link href="/contact" className="k-link">
          Ask us something else ↗
        </Link>
      </main>
    );
  if (["shipping", "returns", "privacy", "terms"].includes(path)) {
    const policies = content<Record<string, string>>("policies");
    return (
      <main id="main" className="k-page prose-page">
        <Intro
          eyebrow="The details"
          title={titles[path]}
          copy={
            content<Flags>("flags").approvedPolicies
              ? undefined
              : "Prelaunch policy draft · awaiting business approval"
          }
        />
        <p className="policy-copy">{policies[path]}</p>
        <Link href="/contact" className="k-link">
          Contact Kairos ↗
        </Link>
      </main>
    );
  }
  const future = content<FutureSection[]>("sections").find(
    (s) => s.enabled && s.slug === path,
  );
  if (future)
    return (
      <main id="main">
        <section className="landing-hero">
          <div>
            <span className="k-label">A new chapter at Kairos</span>
            <h1>{future.title}</h1>
            {future.body.split("\n\n").map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <Link className="k-link" href="/contact">
              Find out more ↗
            </Link>
          </div>
          <ImageSlot src={future.image} alt={future.title} />
        </section>
      </main>
    );
  notFound();
}
