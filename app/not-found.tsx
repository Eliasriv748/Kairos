import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main" className="kairos k-page">
      <span className="k-label">404 / A moment misplaced</span>
      <h1 style={{ margin: "30px 0" }}>Another path awaits.</h1>
      <p>We couldn’t find this page.</p>
      <Link className="k-button primary" href="/" style={{ marginTop: 30 }}>
        Back to Kairos ↗
      </Link>
    </main>
  );
}
