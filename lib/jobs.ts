import type Stripe from "stripe";
import { db, transaction } from "./db";
import { env } from "./env";
import { processStripeEvent, releaseOrder, stripe } from "./commerce";
export async function runJobs() {
  let reconciled = 0;
  let sent = 0;
  const failures: string[] = [];
  if (env().COMMERCE_PROVIDER === "stripe") {
    const orders = db()
      .prepare(
        "SELECT id,session_id,status,created FROM orders WHERE status IN ('creating','pending','processing') AND created<? ORDER BY created LIMIT 50",
      )
      .all(Date.now() - 60000) as {
      id: string;
      session_id: string | null;
      status: string;
      created: number;
    }[];
    for (const order of orders)
      try {
        let session: Stripe.Checkout.Session | null = null;
        if (order.session_id)
          session = await stripe().checkout.sessions.retrieve(order.session_id);
        else {
          for await (const candidate of stripe().checkout.sessions.list({
            created: {
              gte: Math.floor(order.created / 1000) - 5,
              lte: Math.floor(order.created / 1000) + 300,
            },
            limit: 100,
          }))
            if (candidate.metadata?.orderId === order.id) {
              session = candidate;
              break;
            }
          if (!session && order.created < Date.now() - 35 * 60000) {
            transaction(() => releaseOrder(order.id, "failed"));
            reconciled++;
            continue;
          }
        }
        if (!session) continue;
        db()
          .prepare(
            "UPDATE orders SET session_id=?,status=CASE WHEN status='creating' THEN 'pending' ELSE status END WHERE id=?",
          )
          .run(session.id, order.id);
        const type =
          session.status === "expired"
            ? "checkout.session.expired"
            : session.status === "complete"
              ? "checkout.session.completed"
              : null;
        if (type) {
          processStripeEvent({
            id: `reconcile:${session.id}:${session.payment_status}:${session.status}`,
            type,
            data: { object: session },
          } as Stripe.Event);
          reconciled++;
        }
      } catch {
        failures.push(`order:${order.id}`);
      }
  }
  const e = env();
  if (e.EMAIL_API_KEY && e.EMAIL_FROM) {
    const rows = db()
      .prepare(
        "SELECT * FROM outbox WHERE sent IS NULL AND lease_until<? AND attempts<20 ORDER BY rowid LIMIT 20",
      )
      .all(Date.now()) as {
      id: string;
      recipient: string;
      subject: string;
      body: string;
    }[];
    for (const mail of rows) {
      const claim = db()
        .prepare(
          "UPDATE outbox SET lease_until=?,attempts=attempts+1 WHERE id=? AND sent IS NULL AND lease_until<?",
        )
        .run(Date.now() + 120000, mail.id, Date.now());
      if (!claim.changes) continue;
      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${e.EMAIL_API_KEY}`,
            "Content-Type": "application/json",
            "Idempotency-Key": `kairos/${mail.id}`,
          },
          body: JSON.stringify({
            from: e.EMAIL_FROM,
            to: [mail.recipient],
            subject: mail.subject,
            text: mail.body,
          }),
          signal: AbortSignal.timeout(15000),
        });
        if (!response.ok) throw new Error("Email service rejected message");
        db()
          .prepare("UPDATE outbox SET sent=?,lease_until=0 WHERE id=?")
          .run(Date.now(), mail.id);
        sent++;
      } catch {
        failures.push(`mail:${mail.id}`);
      }
    }
  }
  return { reconciled, sent, failures };
}
