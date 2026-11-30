import { Home } from "@/components/home/home";
import { StoreShell } from "@/components/shared/store";
import { catalog } from "@/lib/commerce";
import { content } from "@/lib/db";
import type { HomeContent, SiteSettings } from "@/lib/content";
export const dynamic = "force-dynamic";
// Home title and description come from saved Home content.
export async function generateMetadata() {
  const h = content<HomeContent>("home");
  return { title: { absolute: h.seoTitle }, description: h.seoDescription };
}
// Load catalog and store settings for the homepage. Edit the layout in components/home.
export default async function Page() {
  const products = await catalog();
  return (
    <StoreShell settings={content<SiteSettings>("settings")}>
      <Home products={products} />
    </StoreShell>
  );
}
