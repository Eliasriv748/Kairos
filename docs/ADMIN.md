# Administration guide

Open `/admin` and sign in using the administrator provisioned from the host CLI. No login link is shown publicly. Every data read that exposes administration records and every mutation checks authentication server-side; the screen being reachable is not authorization. Sessions expire after eight hours. Sign out on shared devices.

## Content, without code

Choose **Content**, open an area, edit the labeled form fields, then save. Changes publish immediately. A version check rejects stale saves if another session changed the same content. Reload to obtain the latest revision before reapplying edits.

- **Home**: SEO title/description and shared tea/fragrance landing-page images. The homepage itself intentionally displays only the medallions; earlier editorial fields are retained as drafts.
- **Settings**: announcement, opening details, city, address and hours; these update the shared header/footer, homepage and contact page.
- **FAQ**: add, remove and edit questions and answers using labeled fields.
- **About**: story, heading and image. Separate paragraphs with a blank line.
- **Menu**: names, descriptions and display prices. Confirm ingredients, allergens and final business pricing before launch. This is the in-store menu, separate from commerce stock.
- **Brands**: editorial house names, URL slugs, subtitles, stories, images and demo labels. Add or retire rows through the form. Set the house name to the Shopify vendor to connect its product collection. Duplicate slugs must be avoided.
- **Quiz**: six questions, labels, choice IDs and descriptions. Keep the `family` question ID to preserve its extra weighting. Product tags matching choice IDs drive scoring. No answers are stored on the server.
- **Policies**: owner-approved shipping, returns, privacy and terms text. The defaults are prelaunch drafts, not legal policies.
- **Flags**: reservations and future services are disabled initially. `Approved policies` enables hosted checkout only after all policies, payment settings, inventory and shipping arrangements are verified. The ceremonies/dining/expanded-collection flags record approval state for later additions; they do not silently launch a schedule or dining service.
- **Sections**: add future editorial pages with a unique single-segment slug, title, body, image, enabled flag and search description. Disabled sections return 404. Reserved built-in slugs are rejected. Publish only approved content; share the new URL deliberately. Navigation placement remains an editorial decision rather than automatically exposing experimental sections.

Upload a JPEG, PNG or WebP under 5 MB. The server validates file signatures, writes a random filename and gives you a local `/uploads/...` path. Paste it into an image field. SVG uploads are rejected. Shopify CDN image URLs are supported; arbitrary external image hosts and script URLs are rejected. Uploaded images need hosting persistence and backups. Product slots remain blank until you assign a real image.

## Products and inventory

In Shopify mode edit products, images, variants, prices and stock in Shopify. The local admin deliberately disables those commerce mutations. Quiz mappings are Shopify product tags.

In demo or Stripe mode use **Products**. IDs must be unique lowercase hyphenated names. Treat product and variant IDs as immutable after publication. Set the category to `matcha` or `fragrance`. Prices are integer USD cents (`2800` = $28.00). Add tags matching the quiz choice IDs. Each Stripe variant needs its dashboard Price ID; the server verifies the Price before checkout. Demo products cannot be purchased in Stripe mode. Remove the demo label only when the product is approved and accurately described.

Use **Inventory** to set physical stock. Held quantities appear separately; stock cannot be reduced below quantities held for pending checkout. A new variant starts with zero stock. Retire a product by making its variants unavailable. Do not delete order history or reuse variant IDs. When checkout is pending, avoid changing its product, variant, pricing or currency configuration until it settles.

## Orders

The order list displays verified payment state, ID, amount and timestamp. Pending and processing orders are not paid. Look up the ID in Stripe’s Checkout Session metadata for customer and shipping details. The server ignores success-page claims. The signed webhook and authenticated reconciliation job establish payment status. Manage refunds, disputes, labels and fulfillment in Stripe and the business’s approved shipping workflow; the website never silently issues a charge or refund from admin.

The displayed order amount is the merchandise subtotal; Stripe checkout is authoritative for discounts, shipping and tax. Shopify orders, customer details and confirmations stay in Shopify.

## Reservations

Create approved dates under **Reservations** with title, local date/time, capacity and enabled status. Guest displays use New York time. Turn on the reservations flag only when the service, availability and confirmation delivery are approved. Empty/disabled schedules show a clear prelaunch state.

Bookings are immediately confirmed against transactionally checked capacity. A guest email cannot have two active reservations for the same slot. Cancellations are repeatable and release places. Guests receive private cancellation links on-screen and in the email outbox. Admin cancellation queues an update message. Capacity cannot be lowered below confirmed guest counts, and times cannot be moved while confirmed guests remain. Cancel and contact guests before rescheduling.

## Operations

**Inquiries** stores submitted contact messages. **Outbox** shows queued/sent confirmations and retry counts. Configure the delivery provider and scheduled `/api/jobs` task before relying on email. **Audit** records authenticated content, product, stock, slot, upload and account operations by actor and time; it is not publicly readable. The database is not a tamper-proof compliance ledger. Include access control and backup retention in the host’s operations policy.

To reset access, run `npm run admin:create -- email` with the new password supplied via `KAIROS_ADMIN_PASSWORD`. It revokes all sessions for that administrator. Keep secrets out of shell history, source control and shared screenshots. There are no hidden default credentials.
