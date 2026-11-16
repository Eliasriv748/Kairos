import { Home } from "@/components/home";
import { StoreShell } from "@/components/store";
import { content } from "@/lib/db";
import type { HomeContent, SiteSettings } from "@/lib/content";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const h = content<HomeContent>("home");
  return { title: { absolute: h.seoTitle }, description: h.seoDescription };
}
export default function Page() {
  return (
    <StoreShell hub settings={content<SiteSettings>("settings")}>
      <Home content={content<HomeContent>("home")} />
    </StoreShell>
  );
}
