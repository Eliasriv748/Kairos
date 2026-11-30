import { Admin } from "@/components/admin/admin";
import Link from "next/link";
export const metadata = {
  title: "Private administration",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <div className="kairos">
      <header className="k-header">
        <Link className="k-wordmark" href="/">
          KAIROS<span>PRIVATE ADMINISTRATION</span>
        </Link>
        <Link className="k-link" href="/">
          View site ↗
        </Link>
      </header>
      <main id="main" className="k-page">
        <Admin />
      </main>
    </div>
  );
}
