"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="kairos k-page">
      <span className="k-label">A brief interruption</span>
      <h1 style={{ margin: "25px 0" }}>Let’s try that again.</h1>
      <p>The shop is temporarily unavailable. Your bag has been kept.</p>
      <div className="admin-actions">
        <button className="k-button primary" onClick={reset}>
          Try again ↗
        </button>
        <Link className="k-link" href="/contact">
          Contact Kairos ↗
        </Link>
      </div>
    </main>
  );
}
