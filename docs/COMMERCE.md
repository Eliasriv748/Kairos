# Commerce provider switching

Set `COMMERCE_PROVIDER=demo|shopify|stripe` and restart the server. Components consume the same normalized catalog and cart interface. Carts are associated with their provider, so a provider switch does not reuse incompatible variant IDs. Environment configuration is validated server-side. Do not change providers with pending orders; resolve or migrate them first, and continue handling outstanding provider events until all earlier transactions settle.

## Demo

The default provides five fictional products with sample USD prices, variants, availability, persistent bag, filters, search and discovery. Checkout stops at an explicit no-payment page. No external commerce calls are made. Draft policy pages are marked as awaiting approval. Replace the image slots through administration or connect Shopify.

## Shopify

Set the `.myshopify.com` domain, Storefront access token and supported API version (default `2026-10`). Configure the Headless channel and publish the intended products and collections to it. Shopify remains the source of truth for product names, descriptions, images, variants, prices and availability. Local product administration is disabled in this mode.

Catalog loading paginates products, reads collections and normalizes Storefront product variants. Tag products with quiz choice IDs (`green`, `woody`, `floral`, `matcha`, `hojicha`, `jasmine`, `calm`, `warm`, `uplifted`, `daily`, `evening`, `occasion`, `soft`, `intense`, `fresh`, `smoky`). Use `note:Green tea` style tags to display notes. Set product type to `matcha` or `tea` for the tea collection; other product types appear as fragrance. Local editorial house names should exactly match Shopify vendors so their pages show the relevant catalog selections. Replace fictional houses before launch.

The adapter creates and updates Storefront carts with add/update/remove mutations, synchronizes discount codes and redirects using the returned Cart `checkoutUrl`. It does not use the deprecated Checkout API. Shopify validates stock, prices, shipping, taxes and discount applicability at hosted checkout. Prices shown in the local bag are catalog subtotals; hosted checkout is authoritative for totals and discounts. Products currently expose their first 100 variants; add variant pagination before connecting products with larger variant matrices.

Configure Shopify checkout, markets, currency, shipping, taxes and business policies in the Shopify admin. Current storefront supports a single checkout currency per bag, guest checkout and a curated collection view of up to 100 items per individual collection; product pagination covers the full catalog. No customer-account sign-in or international market selector is included. Orders and customer confirmations remain in Shopify. Configure the post-purchase return destination in Shopify; the local Stripe order status screen does not claim Shopify payment confirmation.

Reference: [Storefront carts](https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/cart/manage).

## Stripe

Set a test secret key and signed webhook secret. Create one-time Stripe Prices in the test dashboard. Add approved products in `/admin`, including immutable unique product/variant IDs, integer USD prices in cents, and corresponding Stripe Price IDs. Mark them as real only after approval (`Demo=false`). Set stock separately; creating a product never invents inventory. Mark each sellable variant available. Before checkout the server verifies configured price IDs are active, one-time and match the catalog amount and currency. Client requests contain variant IDs and quantities, never trusted prices.

Configure `STRIPE_AUTOMATIC_TAX=true` only after Stripe Tax registration and product tax behavior are set up. Set a configured `STRIPE_SHIPPING_RATE` and comma-separated supported `SHIPPING_COUNTRIES` before selling physical goods. Leaving the rate unset creates no shipping charge; choose and approve this deliberately before launch. Stripe supports provider-managed promotion codes on its checkout page.

Point Stripe test webhooks to `/api/stripe/webhook`. Subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `checkout.session.expired`. Verify forwarding secrets separately from production endpoint secrets. Raw-body signatures and timestamp tolerance are verified by the Stripe SDK. An event ID is processed once in the same transaction as stock and order changes. Different success events for the same paid order also cannot consume stock twice.

Checkout reserves stock transactionally before creating the session and uses an idempotency key for the provider call. Stock is held for pending and delayed payments. Confirmed payment consumes held stock and queues confirmation; failed or expired sessions release it. Redirects never prove payment. Ambiguous creation errors remain held for the authenticated reconciliation job. A paid order after already-released inventory raises an operational error for manual reconciliation rather than silently overselling.

For fulfillment, use the Stripe dashboard’s verified Checkout Session to view customer/shipping details and the admin order ID/status. This app does not automatically buy shipping labels, refund charges, or restock refunds. Handle refunds, disputes, fulfillment and inventory return decisions through an approved business process. See [Stripe fulfillment](https://docs.stripe.com/checkout/fulfillment).

## Acceptance in the business’s sandbox

1. Publish only approved test products; add correct pricing and images.
2. Exercise available and sold-out variants, quantities, discounts, shipping and taxes.
3. Complete a test payment; verify the signed webhook marks payment and decreases stock once.
4. Replay the same event, deliver success events in a different order, test delayed success/failure and expired sessions.
5. Interrupt checkout creation and verify reconciliation resolves the order and its holds.
6. Verify the confirmation outbox and email delivery, then exercise returns/refunds manually.
7. Recheck business policies and inventory; approve checkout using the admin policy flag only after review.

Live Stripe keys are blocked until `ALLOW_LIVE_PAYMENTS=true`. Enabling that flag or switching to a live Shopify catalog requires owner authorization. This project has not performed live charges or store mutations.
