import { env } from "@/lib/env";
import { catalog } from "@/lib/commerce";
import { content } from "@/lib/db";
import type { Brand } from "@/lib/catalog";
import type { FutureSection } from "@/lib/content";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const paths = [
    "",
    "matcha",
    "matcha/menu",
    "matcha/products",
    "fragrance",
    "fragrance/products",
    "fragrance/brands",
    "shop",
    "about",
    "contact",
    "faq",
    "shipping",
    "returns",
    "privacy",
    "terms",
    "discovery",
    "reservations",
    ...content<Brand[]>("brands").map((b) => `fragrance/brands/${b.slug}`),
    ...(await catalog()).map((p) => `products/${p.slug}`),
    ...content<FutureSection[]>("sections")
      .filter((s) => s.enabled)
      .map((s) => s.slug),
  ];
  return paths.map((path) => ({ url: `${env().SITE_URL}/${path}` }));
}
