# Deployment and operations

## Runtime and persistence

Deploy the Next.js Node server to a single VM or single-instance container host with an attached persistent disk. Use Node 24.13+ LTS or 26 LTS. Install with `npm ci`, run `npm run build`, then `npm start`. A reverse proxy should terminate HTTPS and forward to port 3000 on loopback. Configure request body limits (6 MB for image uploads, 1 MB otherwise), network-level request throttling, security monitoring and access logs at the proxy. Trust client IP headers only from that proxy.

This application is not a static export and its SQLite storage is not suitable for ephemeral Vercel functions or multiple concurrent hosts. For those deployment targets first replace SQLite with a durable managed database, migrate the SQL transaction boundaries, and replace local uploads with object storage. Do not deploy as-is to an ephemeral host.

Set runtime environment variables from `.env.example`. Use an absolute `DATABASE_PATH` on the persistent disk. The `public/uploads` directory must also be persistent (mount it from the disk). Restrict both storage locations to the service user. Include `db/migrations` and local font assets in the release. Set the exact HTTPS `SITE_URL`; mutations reject requests with a different origin. Build with the intended provider configuration; do not ship secrets in public build variables.

Initialize the database with `npm run db:seed` under the same runtime environment. Repeatable `CREATE TABLE IF NOT EXISTS` migration and `INSERT OR IGNORE` seed statements preserve existing edits. Future schema changes require new versioned migrations and a backup before application. Provision an administrator through the CLI, then remove its setup password environment variable.

Before starting a release, run lint, typecheck, unit tests, production build and browser QA in CI. Use a staging environment with provider test keys. Read the production checklist before enabling checkout or reservation flags. Never copy test databases or test administrators into production.

## Scheduled work

Generate a random secret of at least 32 characters for `JOB_SECRET`. Schedule `POST /api/jobs` every minute with `Authorization: Bearer <JOB_SECRET>`. Keep the secret in the scheduler’s secret store. The endpoint is disabled when its secret is absent. Use a scheduler capable of allowing the handler sufficient time (20 outbound messages per invocation plus Stripe reconciliation). Alert if its `failures` array is nonempty or orders remain in `creating` for more than 35 minutes.

Stripe reconciliation resolves known sessions and ambiguous create requests before releasing stock. A local timeout alone does not prove a provider session failed. Paid status is based on verified Stripe events or authenticated retrieval from Stripe, never URL parameters. Delayed payments retain their inventory until paid or failed. Monitor long-running delayed payments and investigate in Stripe.

Email is a transactional outbox sent through Resend’s HTTPS API. Supply `EMAIL_API_KEY`, a verified `EMAIL_FROM`, and optionally `CONTACT_EMAIL` for contact-inquiry notifications. No marketing mailing list is implemented. Every message uses a stable idempotency key and a short delivery lease to avoid concurrent workers sending the same message. Retry failures; monitor messages at 20 attempts and investigate before resetting attempts. Resend idempotency retention is finite; manually reconcile ambiguous deliveries older than the provider’s retention window before retrying.

The guest receives an on-screen confirmation and cancellation link even without email configuration. Keep reservations disabled until delivery has been tested and approved. Do not delete or rotate cancellation URLs already sent to guests without a replacement process.

## Backups and recovery

Use SQLite’s online backup facility or stop the service before copying the database. Do not copy only the main database while an uncheckpointed WAL is active. Back up uploads alongside the database; encrypt backups, restrict access and perform a restore rehearsal. Choose retention periods with the business. Orders, contact messages and reservations contain personal data; implement the approved retention schedule before launch.

Monitor server errors, provider failures, webhook delivery failures, disk usage, outbox age, inventory holds and backup success. Avoid logging secrets, full webhook payloads or customer message bodies. Webhook processing logs event IDs and operational errors. Configure hosting alert routing with the owner.

For credential compromise: reset the administrator password using the CLI to revoke sessions, rotate affected provider and scheduler secrets, and inspect the audit log. Password changes require host access; there is no insecure email reset flow.

## Security limits

Security headers prohibit framing, restrict image hosts and disable unneeded device permissions. The CSP allows inline Next.js scripts; a strict nonce-based CSP can be added if required by the hosting threat model. Terminate HTTPS and enable HSTS at the production reverse proxy after validating the domain. Rate limits in the app are shared by email/cart and global service, and must be supplemented by edge/IP throttling. This is an administrator-only authorization model; every provisioned administrator has full site access. Add role-specific authorization before introducing staff accounts with different privileges.
