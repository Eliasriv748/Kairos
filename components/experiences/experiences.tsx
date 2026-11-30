"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, ProductCard } from "@/components/shared/store";
import { recommend, type Item, quizQuestions } from "@/lib/catalog";
import type { Slot } from "@/lib/reservations";
// Scent quiz flow. Edit questions and recommendation tags in lib/catalog.ts or in Admin.
export function Quiz({
  products,
  questions,
}: {
  products: Item[];
  questions: typeof quizQuestions;
}) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const title = useRef<HTMLHeadingElement>(null);
  const question = questions[step];
  const results = recommend(products, answers);
  function move(next: number) {
    setStep(next);
    requestAnimationFrame(() => title.current?.focus());
  }
  return (
    <div className="quiz">
      <div
        className="quiz-progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={questions.length}
        aria-valuenow={step}
        aria-label={`Question ${Math.min(step + 1, questions.length)} of ${questions.length}`}
      >
        <span style={{ width: `${(step / questions.length) * 100}%` }} />
      </div>
      {step < questions.length ? (
        <>
          <span className="k-label">
            {String(step + 1).padStart(2, "0")} /{" "}
            {String(questions.length).padStart(2, "0")} · Follow your instincts
          </span>
          <h2 ref={title} tabIndex={-1}>
            {question.label}
          </h2>
          <fieldset>
            <legend className="sr-only">{question.label}</legend>
            {question.choices.map(([value, label, detail]) => (
              <label
                className={`quiz-choice ${answers[question.id] === value ? "selected" : ""}`}
                key={value}
              >
                <input
                  type="radio"
                  name={question.id}
                  value={value}
                  checked={answers[question.id] === value}
                  onChange={() =>
                    setAnswers({ ...answers, [question.id]: value })
                  }
                />
                <span>
                  <strong>{label}</strong>
                  <small>{detail}</small>
                </span>
                <span aria-hidden="true">↗</span>
              </label>
            ))}
          </fieldset>
          <div className="quiz-controls">
            <button
              className="text-button"
              disabled={step === 0}
              onClick={() => move(step - 1)}
            >
              ← Previous
            </button>
            <button
              className="k-button primary"
              disabled={!answers[question.id]}
              onClick={() => move(step + 1)}
            >
              {step === questions.length - 1 ? "Meet your scents" : "Continue"}{" "}
              ↗
            </button>
          </div>
        </>
      ) : (
        <>
          <span className="k-label">An introduction, just for you</span>
          <h2 ref={title} tabIndex={-1}>
            Your moment,
            <br />
            <em>in scent.</em>
          </h2>
          <p>
            Family preferences carry three points; each other shared preference
            carries one. These are starting points for discovery, rather than a
            promise of personal fit. Your answers stay in this browser session.
          </p>
          {results.length ? (
            <div className="k-product-grid">
              {results.map(({ product, score }) => (
                <div key={product.id}>
                  <ProductCard product={product} />
                  <p className="fine-print">
                    {score} shared preference points ·{" "}
                    {product.tags
                      .filter((t) => Object.values(answers).includes(t))
                      .join(", ")}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="notice">
              No available fragrances are mapped yet. Please explore the
              collection or ask us for guidance.
            </p>
          )}
          <button
            className="k-button"
            onClick={() => {
              setAnswers({});
              move(0);
            }}
          >
            Begin again ↗
          </button>
        </>
      )}
    </div>
  );
}
// Contact form fields and submission feedback.
export function ContactForm() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  return sent ? (
    <div role="status" className="form-success">
      <h2>A moment received.</h2>
      <p>
        Your message is saved for the Kairos team. Thank you for reaching out.
      </p>
      <Link className="k-link" href="/">
        Back to Kairos ↗
      </Link>
    </div>
  ) : (
    <form
      className="k-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setStatus("");
        try {
          await api("contact", Object.fromEntries(f));
          setSent(true);
        } catch (error) {
          setStatus((error as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Your name
        <input name="name" autoComplete="name" required maxLength={120} />
      </label>
      <label>
        Email address
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
        />
      </label>
      <label>
        A few words
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={5000}
          rows={6}
        />
      </label>
      <label className="honeypot" aria-hidden="true">
        Leave empty
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="fine-print">
        We use these details to respond to your inquiry.{" "}
        <Link href="/privacy">Privacy details</Link>
      </p>
      <button className="k-button primary" disabled={busy}>
        {busy ? "Sending…" : "Send your note ↗"}
      </button>
      <p role="alert">{status}</p>
    </form>
  );
}
// Guest details and selectable reservation slots.
export function ReservationForm({ slots }: { slots: Slot[] }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{
    id: string;
    cancellationUrl: string;
  } | null>(null);
  if (receipt)
    return (
      <div className="form-success" role="status">
        <h2>A moment reserved.</h2>
        <p>Your confirmation: {receipt.id}</p>
        <p>
          Your reservation is confirmed. Keep your confirmation number and this
          private link to manage or cancel your reserved places.
        </p>
        <Link className="k-link" href={receipt.cancellationUrl}>
          Manage / cancel reservation ↗
        </Link>
      </div>
    );
  return (
    <form
      className="k-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setStatus("");
        const value = Object.fromEntries(new FormData(e.currentTarget));
        try {
          setReceipt(
            await api("reservations", {
              ...value,
              guests: Number(value.guests),
            }),
          );
        } catch (error) {
          setStatus((error as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Choose a moment
        <select name="slotId" required defaultValue="">
          <option value="" disabled>
            Select a time
          </option>
          {slots.map((s) => (
            <option key={s.id} value={s.id} disabled={s.remaining === 0}>
              {s.title} ·{" "}
              {new Date(s.starts).toLocaleString("en-US", {
                timeZone: "America/New_York",
              })}{" "}
              New York · {s.remaining} places
            </option>
          ))}
        </select>
      </label>
      <label>
        Guests
        <select name="guests">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <label>
        Your name
        <input name="name" autoComplete="name" required maxLength={120} />
      </label>
      <label>
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
        />
      </label>
      <button className="k-button primary" disabled={busy}>
        {busy ? "Checking availability…" : "Reserve this moment ↗"}
      </button>
      <p role="alert">{status}</p>
      <p className="fine-print">
        Times are shown in New York time. A private cancellation link is
        provided after booking. No payment is collected.
      </p>
    </form>
  );
}
// Reservation lookup and cancellation using the guest’s private link.
export function CancelReservation() {
  const params = useSearchParams();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div className="k-form">
      <p>Cancel your reserved places and make room for another guest.</p>
      <button
        className="k-button primary"
        disabled={busy || done || !params.get("token")}
        onClick={async () => {
          setBusy(true);
          try {
            await api("reservations/cancel", { token: params.get("token") });
            setDone(true);
            setMessage("Your reservation has been cancelled.");
          } catch (e) {
            setMessage((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {done ? "Cancelled" : busy ? "Cancelling…" : "Confirm cancellation"}
      </button>
      <p role="status">{message}</p>
    </div>
  );
}
