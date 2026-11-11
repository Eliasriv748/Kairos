# Production readiness

The application is implemented for local demo operation and sandbox integration. A production build passing does not establish business readiness or verify accounts that have not been supplied.

## Application acceptance

- [ ] `npm ci`, lint, typecheck, unit tests, production build and browser QA pass on the deployment host’s Node version.
- [ ] Review desktop, tablet and mobile screenshots in `qa/`; verify the owner’s final photography and all content.
- [ ] Review the keyboard coin, focus visibility, mobile menu, reduced-motion settings, form labels and screen-reader flow with final content.
- [ ] Repeat the browser accessibility check after adding images and changing colors.
- [ ] Confirm catalog empty, product unavailable, no quiz matches, provider errors, bag recovery, cancellation and 404 states.

## Exact missing business requirements

- [ ] Approved brand assets and photography; image rights and product ingredient/safety information.
- [ ] Confirmed company/trading identity, opening announcement, boutique address, hours and contact mailbox. None is invented by the seed.
- [ ] Final catalog, actual inventory, prices, brands and signed partner permissions. Fictional demo houses must be replaced or remain clearly marked.
- [ ] Approved shipping geography, fragrance shipping restrictions, carrier, fees, tax behavior, returns policy, legal terms, privacy controller/processor disclosures and personal-data retention.
- [ ] Approved reservation service, guest policies, dates, capacity and cancellation rules. No slots exist by default.

## Commerce and delivery accounts

- [ ] Shopify: domain, Storefront token, channel-published products/collections, approved shipping/tax/markets/checkout settings and end-to-end sandbox checkout.
- [ ] Or Stripe: test secret, signed endpoint secret, configured one-time Prices, approved local product mappings/stock, shipping rate, tax registration/configuration and complete sandbox payment tests.
- [ ] Test repeated and reordered webhooks, delayed success/failure, expired sessions and checkout creation failures against the actual provider sandbox. Local fixtures cover these business transitions, not the external account configuration.
- [ ] Verified sender domain, Resend credentials, incoming contact mailbox, delivery tests and a monitored transactional outbox.
- [ ] Monitor payment failures, reconciliation failures, refunds and disputes; establish manual shipping/fulfillment procedures.
- [ ] Resolve pending orders before switching providers. Keep processing old-provider events until earlier transactions settle.

## Hosting and operations

- [ ] Explicit authorization to publish and to enable live payment keys; neither action has been taken during implementation.
- [ ] Hosting account, production domain, DNS, TLS, exact HTTPS `SITE_URL` and reverse-proxy limits.
- [ ] One persistent Node host with local SQLite storage and persistent upload mount. No ephemeral database or unapproved replicas.
- [ ] Private production administrator provisioned; no QA credentials or fixture databases copied into production.
- [ ] Secrets stored in hosting configuration; database/upload permissions restricted; `.env` and data excluded from version control.
- [ ] Authenticated scheduled job every minute, error alerts, database/upload backups and successful restore rehearsal.
- [ ] Edge/IP abuse protection, HTTPS/HSTS, operational access logs and retention policy.
- [ ] Review policy text; then set the policy-approval flag. Keep future features off until approved.

## Current limits to understand

SQLite is a supported, single-host database choice; horizontal replicas require a database migration. Catalog and cart pricing is revalidated; the payment provider’s final total is authoritative. Local products currently support USD. Shopify supports provider currencies with one currency per bag; this UI has no market selector. Curated individual Shopify collection views show the first 100 products. Admin is a full-access role; no staff permission matrix is included. Automatic shipping labels, refund automation and marketing campaigns are outside this implementation. Transactional emails require the configured worker and external delivery service.
