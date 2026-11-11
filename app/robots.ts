import { env } from "@/lib/env";
export const dynamic = "force-dynamic";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: env().COMMERCE_PROVIDER === "demo" ? undefined : "/",
      disallow:
        env().COMMERCE_PROVIDER === "demo"
          ? "/"
          : [
              "/admin",
              "/api",
              "/cart",
              "/checkout",
              "/order/",
              "/reservations/cancel",
            ],
    },
    sitemap: `${env().SITE_URL}/sitemap.xml`,
  };
}
