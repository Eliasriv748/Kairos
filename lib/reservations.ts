import { randomBytes, randomUUID } from "node:crypto";
import { content, db, transaction, queueMail } from "./db";
import { hash } from "./security";
import { env } from "./env";
import type { Flags } from "./content";
export type Slot = {
  id: string;
  title: string;
  starts: string;
  capacity: number;
  remaining: number;
};
export function availableSlots(): Slot[] {
  if (!content<Flags>("flags").reservations) return [];
  return db()
    .prepare(
      "SELECT s.id,s.title,s.starts,s.capacity,s.capacity-COALESCE(SUM(CASE WHEN r.status='confirmed' THEN r.guests ELSE 0 END),0) AS remaining FROM slots s LEFT JOIN reservations r ON r.slot_id=s.id WHERE s.enabled=1 AND s.starts>? GROUP BY s.id ORDER BY s.starts",
    )
    .all(new Date().toISOString()) as Slot[];
}
export function reserve(input: {
  slotId: string;
  name: string;
  email: string;
  guests: number;
}) {
  const token = randomBytes(32).toString("hex");
  const id = randomUUID();
  transaction(() => {
    const slot = availableSlots().find((s) => s.id === input.slotId);
    if (!slot || slot.remaining < input.guests)
      throw new Error(
        "This time no longer has enough places. Please choose another.",
      );
    if (
      db()
        .prepare(
          "SELECT id FROM reservations WHERE slot_id=? AND email=? AND status='confirmed'",
        )
        .get(input.slotId, input.email)
    )
      throw new Error("This email already has a reservation at this time.");
    db()
      .prepare("INSERT INTO reservations VALUES(?,?,?,?,?,'confirmed',?,?)")
      .run(
        id,
        input.slotId,
        input.email,
        input.name,
        input.guests,
        hash(token),
        Date.now(),
      );
    queueMail(
      input.email,
      "Your Kairos reservation",
      `Your reservation for ${input.guests} at ${slot.starts} is confirmed. Keep this private cancellation link: ${env().SITE_URL}/reservations/cancel?token=${token}`,
    );
  });
  return { id, cancellationUrl: `/reservations/cancel?token=${token}` };
}
export function cancelReservation(token: string) {
  return transaction(() => {
    const row = db()
      .prepare("SELECT id,email,status FROM reservations WHERE token_hash=?")
      .get(hash(token)) as
      { id: string; email: string; status: string } | undefined;
    if (!row) throw new Error("Reservation link not found.");
    if (row.status === "cancelled") return;
    db()
      .prepare("UPDATE reservations SET status='cancelled' WHERE id=?")
      .run(row.id);
    queueMail(
      row.email,
      "Your Kairos reservation is cancelled",
      "Your reservation has been cancelled. We hope to share another moment with you soon.",
    );
  });
}
