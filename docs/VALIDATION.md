# Verification record

Rechecked on 2026-11-11: lint, TypeScript, all 18 server/integration tests, the production build, and browser QA passed (81 responsive route checks plus the interaction and accessibility checks below).

Verified locally on Windows with Node 25.8.1, Next.js 16.4.3, React 19.3.1 and TypeScript 6.0.3. Deployment should use the documented LTS runtime and repeat acceptance there.

| Check | Result |
| --- | --- |
| ESLint | Passed, no errors or warnings |
| TypeScript | Passed |
| Automated server/integration tests | 18 passed, 0 failed |
| Optimized production build | Passed |
| Responsive browser checks | 27 representative routes at 1440, 768 and 390 px: 81 passed |
| Browser accessibility | Seven representative pages: no violations from WCAG 2 A/AA and 2.1 AA tagged axe checks |
| Client runtime errors | None in the accepted production browser run |
| Dependency installation | Lockfile installation dry run passed; npm reported no vulnerabilities at installation |
| Patch whitespace check | Passed |

The server tests cover environment validation and live-key blocking, repeatable seed behavior, salted password verification, origins and rate limits, trusted input/image paths, recommendation weighting and availability, reservation capacity and cancellation, inventory rollback, cart serialization, server-validated Stripe Price mappings, inventory holds, signed raw webhooks, duplicate and reordered events, delayed payments, Shopify pagination and Cart mutations, email delivery leases and idempotency, and reconciliation of expired or ambiguous sessions.

The browser suite uses its own database and local administrator. It covers keyboard coin navigation, touch navigation, search, filters, empty results, variants, sold-out selections, persisted quantities, demo checkout, all quiz steps and restart, unauthenticated admin rejection, cross-origin rejection, versioned content edits, competing requests for the last reservation place, cancellation, contact persistence, immediate availability of uploaded PNGs, rejection of SVG uploads, the generated social image, paid/failed/pending result messages, real HTTP 404s, robots and sitemap.

Screenshots and the machine-readable report are in ignored `qa/`; the latest accepted report is `qa/results.json`. No external payment or mail services are contacted by fixtures. No live store inventory, live charge, publication or marketing message was created.

Emulated browser widths and automated accessibility checks do not replace final owner review, assistive-technology review or physical-device acceptance with final photography. Shopify, Stripe, email, domain, hosting and business policy acceptance remain external requirements in the production checklist.
