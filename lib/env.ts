import { z } from "zod";

const schema = z.object({
  COMMERCE_PROVIDER: z.enum(["demo", "shopify", "stripe"]).default("demo"),
  SITE_URL: z
    .string()
    .url()
    .refine(
      (value) => /^https?:\/\//.test(value),
      "SITE_URL must use HTTP or HTTPS",
    )
    .default("http://localhost:3000"),
  DATABASE_PATH: z.string().default("./data/kairos.sqlite"),
  SHOPIFY_STORE_DOMAIN: z
    .string()
    .regex(/^[a-z0-9-]+\.myshopify\.com$/)
    .optional(),
  SHOPIFY_STOREFRONT_TOKEN: z.string().min(10).optional(),
  SHOPIFY_API_VERSION: z
    .string()
    .regex(/^20\d{2}-(01|04|07|10)$/)
    .default("2026-10"),
  STRIPE_SECRET_KEY: z.string().startsWith("sk_").optional(),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
  STRIPE_AUTOMATIC_TAX: z.enum(["true", "false"]).default("false"),
  STRIPE_SHIPPING_RATE: z.string().startsWith("shr_").optional(),
  SHIPPING_COUNTRIES: z
    .string()
    .regex(/^[A-Z]{2}(,[A-Z]{2})*$/)
    .default("US"),
  ALLOW_LIVE_PAYMENTS: z.enum(["true", "false"]).default("false"),
  JOB_SECRET: z.string().min(32).optional(),
  EMAIL_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().email().optional(),
  CONTACT_EMAIL: z.string().email().optional(),
});
export function env() {
  const value = schema.parse(process.env);
  if (
    value.COMMERCE_PROVIDER === "shopify" &&
    (!value.SHOPIFY_STORE_DOMAIN || !value.SHOPIFY_STOREFRONT_TOKEN)
  )
    throw new Error(
      "Shopify mode requires its store domain and Storefront token.",
    );
  if (
    value.COMMERCE_PROVIDER === "stripe" &&
    (!value.STRIPE_SECRET_KEY || !value.STRIPE_WEBHOOK_SECRET)
  )
    throw new Error(
      "Stripe mode requires a secret key and signed webhook secret.",
    );
  if (
    value.STRIPE_SECRET_KEY?.startsWith("sk_live_") &&
    value.ALLOW_LIVE_PAYMENTS !== "true"
  )
    throw new Error("Live payments are disabled.");
  if (
    process.env.NODE_ENV === "production" &&
    !value.SITE_URL.startsWith("https://") &&
    !value.SITE_URL.includes("localhost")
  )
    throw new Error("Production SITE_URL must use HTTPS.");
  return value;
}
