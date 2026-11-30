# Kairos

The Kairos storefront and café menu. Built with Next.js, SQLite, and demo, Shopify, or Stripe commerce.

The unrelated earlier design project is archived in `references/previous-project/` and excluded from the app. Its product photos are not used. Temporary image slots remain for the owner’s photography. Cormorant Garamond and Manrope are self-hosted open-source fonts; see `docs/IDENTITY.md`.

## Run locally

Use Node 24 LTS (24.13 or newer) or Node 26 LTS, with npm. The application uses Node’s built-in SQLite driver and requires a writable persistent filesystem.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run db:seed
npm run dev
```

Open http://localhost:3000. Demo mode requires no external account. `.env.local` is read by Next; CLI scripts read environment variables from the terminal. The seed is safe to repeat and does not overwrite edits. It creates five explicitly fictional sample selections, two fictional editorial houses, six quiz questions, draft policies, and no opening dates or reservation slots.

For CLI commands with settings from `.env.local`, use `node --env-file=.env.local --import tsx scripts/seed.ts` (or `scripts/admin.ts`).

Create the first administrator with a private terminal environment variable; no default login exists:

```powershell
$env:KAIROS_ADMIN_PASSWORD = 'replace-with-a-unique-password-of-at-least-14-characters'
npm run admin:create -- owner@example.com
Remove-Item Env:KAIROS_ADMIN_PASSWORD
```

Visit `/admin`. This command can also reset an administrator’s password and revokes their existing sessions. Passwords are salted with scrypt; only hashed session tokens are stored. All administration mutations check session authorization and same-origin requests. Login attempts are rate limited. The public site has no admin navigation or registration.

## Where to edit

| What you want to change                                               | Where to edit                                                                                                                                      |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brass case, homepage destinations, or featured product layout         | [Homepage component](components/home/home.tsx) and [brass case styles](app/styles/brass-home.css)                                                  |
| Header, navigation, footer, bag, or reusable product cards            | [Shared storefront component](components/shared/store.tsx) and [storefront styles](app/styles/shopping.css)                                        |
| Store address, hours, announcement, or opening message                | **Admin → Content → Settings** on a running site. See [initial settings](lib/content.ts) for new databases.                                        |
| Café menu layout, spacing, or banner                                  | [Café component](components/cafe/matcha-menu.tsx) and its [stylesheet](components/cafe/matcha-menu.module.css)                                     |
| Café drink names, prices, or descriptions                             | **Admin → Content → Menu**. The [starter menu](lib/content.ts) uses Matcha 116’s published delivery prices as placeholders.                        |
| Fragrance grid, filters, bookcase, or house directory                 | [Fragrance components and styles](components/fragrance/)                                                                                           |
| Houses or fragrance editorial images                                  | **Admin → Content → Houses** or **Fragrance catalog features**                                                                                     |
| Shop All, packaged tea, product detail, Our Story, or Contact layouts | [Storefront page routes](<app/(store)/%5B...slug%5D/page.tsx>). Search for the URL or section comment.                                             |
| Story, FAQ, or policy copy                                            | **Admin → Content**. New database defaults are in [content.ts](lib/content.ts) and [db.ts](lib/db.ts).                                             |
| Product names, photos, prices, variants, or stock                     | **Admin → Products / Inventory** in local modes. In Shopify mode, edit them in Shopify.                                                            |
| Paper texture, colors, typefaces, or breakpoints                      | [Global styles](app/styles/). Start with `interiors.css` for palettes, `globals.css` for typeface tokens, and `responsive.css` for mobile spacing. |
| Scent quiz and booking or contact forms                               | [Experience components](components/experiences/). Quiz defaults are in [catalog.ts](lib/catalog.ts).                                               |

Edits to seeded copy and products in `lib/` apply to new databases. For an existing database, use the matching Admin editor so saved content takes effect on the site.

### Folder layout

- `app/` holds the public URLs, private admin route, API routes, and global styles in `app/styles/`.
- `components/` groups interface code by feature. Page-specific styles sit beside the components they style.
- `lib/` holds content defaults, validation, database access, and commerce logic.
- `public/assets/` holds fonts, site artwork, and sample images. Paths such as `/assets/brass-case.webp` come from this folder and can also be saved in Admin.
- `db/`, `scripts/`, and `tests/` hold schema, setup and QA commands, and automated tests.
- `docs/` holds operating guides. `references/previous-project/` is the archived design.

## Routes

| Area           | Routes and behavior                                                                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home           | `/` — red brass case landing with Cafe and Fragrance entrances and a featured product row                                                                                  |
| Tea            | `/matcha`, `/matcha/menu`, `/matcha/products`                                                                                                                              |
| Fragrance      | `/fragrance`, `/fragrance/brands`, `/fragrance/brands/[slug]`, `/fragrance/products`                                                                                       |
| Catalog        | `/shop`, `/collections/[handle]` (Shopify), `/products/[slug]`; search, family, availability and price sorting; variants, prices and availability                          |
| Shopping       | `/cart`, `/checkout`, `/order/success`, `/order/cancelled`; persistent server carts; hosted checkout handoff                                                               |
| Discovery      | `/discovery`; six questions, weighted recommendations, product links, no quiz-answer storage                                                                               |
| Reservations   | `/reservations`, `/reservations/cancel`; approved slots only, transactional capacity checking and private cancellation links                                               |
| Information    | `/about`, `/contact`, `/faq`, `/shipping`, `/returns`, `/privacy`, `/terms`                                                                                                |
| Administration | `/admin`; homepage metadata, imagery, editorial, menu, houses, quiz, flags, policies, local products, stock, orders, reservations, inquiries, delivery queue and audit log |
| Operations     | `/api/stripe/webhook`, `/api/jobs`, `/robots.txt`, `/sitemap.xml`                                                                                                          |

Unknown routes return a designed 404. Server errors offer recovery. Catalog requests, carts and transactional availability are not cached, preventing stale server-rendered inventory. Images use `next/image`; only local paths and Shopify CDN images are accepted. Placeholder slots do not request remote images.

## Architecture

- App Router and TypeScript, Tailwind CSS 4 plus explicit design tokens in `app/styles/coin.css`.
- `components/shared/store.tsx`: shared visual commerce components; provider-specific operations stay server-side.
- `lib/commerce.ts`: catalog normalization, carts, provider handoff, inventory reservation, idempotent order transitions.
- `lib/db.ts`, `db/migrations/001_initial.sql`: repeatable database initialization, content defaults and transactional helpers. WAL, foreign keys and write-lock waiting are enabled.
- `lib/security.ts`: scrypt, hashed session tokens, strict origin checks, database-backed rate limiting.
- `lib/reservations.ts`: capacity checks and writes in a single immediate transaction; cancellations release places.
- `lib/jobs.ts`: abandoned/ambiguous checkout reconciliation and durable confirmation outbox delivery.
- `lib/validation.ts`: validated content and transactional trust boundaries.
- `tests/core.test.ts`: safe database and provider fixtures. Tests use their own database files under ignored `data/`.

SQLite is an intentional single-host architecture. Use one Node application instance with persistent storage. Do not place its database on a network filesystem or deploy it as ephemeral serverless storage. Scale to multiple application hosts by migrating transactional operations to PostgreSQL before adding replicas. See [deployment](docs/DEPLOYMENT.md).

## Validation

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run qa
```

QA starts its own local production server and browser against an isolated database. It does not publish, use real payment credentials, send email, or modify a live store. Browser QA covers representative widths, routes, empty image slots, accessibility, navigation, quiz, filters, cart persistence, protected admin, and reservations. Consult `qa/results.json` for the latest measured results rather than assuming a test has run.

## Before live launch

Demo mode is the runnable default; all prices and products are illustrative. Shopify and Stripe adapters are implemented but need the business’s test accounts, approved catalog, policies and end-to-end provider acceptance. Live Stripe keys are refused unless explicitly enabled. The admin policy-approval flag gates hosted checkout in both real providers. Reservation and future-service flags are off by default.

No live charge, publication, marketing message or live inventory mutation is performed by setup or tests.

- [Deployment and operations](docs/DEPLOYMENT.md)
- [Commerce switching and fixtures](docs/COMMERCE.md)
- [Administration](docs/ADMIN.md)
- [Production readiness and external requirements](docs/PRODUCTION-CHECKLIST.md)
- [Recorded verification results](docs/VALIDATION.md)
- [Identity and asset guidance](docs/IDENTITY.md)
