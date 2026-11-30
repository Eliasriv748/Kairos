import { Home } from "@/components/home";
import { StoreShell } from "@/components/store";
import { catalog } from "@/lib/commerce";
import { content } from "@/lib/db";
import type { HomeContent, SiteSettings } from "@/lib/content";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const h = content<HomeContent>("home");
  return { title: { absolute: h.seoTitle }, description: h.seoDescription };
}
export default async function Page() {
  const products = await catalog();
  return (
    <StoreShell settings={content<SiteSettings>("settings")}>
      <Home content={content<HomeContent>("home")} products={products} />
    </StoreShell>
  );
}
