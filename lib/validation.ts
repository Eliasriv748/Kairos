import { z } from "zod";
const text = z.string().trim().min(1).max(12000);
const image = z
  .string()
  .max(500)
  .refine(
    (v) =>
      /^\/(assets|uploads)\/[a-zA-Z0-9._-]+$/.test(v) ||
      /^https:\/\/cdn\.shopify\.com\//.test(v),
    "Use a local image or Shopify CDN URL",
  );
const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(100);
export const itemSchema = z.object({
  id: slug,
  slug,
  name: text.max(150),
  brand: text.max(150),
  category: z.enum(["matcha", "fragrance"]),
  family: text.max(80),
  description: text,
  notes: z.array(text.max(100)).max(20),
  image,
  demo: z.boolean(),
  tags: z.array(text.max(80)).max(40),
  variants: z
    .array(
      z.object({
        id: slug,
        name: text.max(150),
        price: z.number().int().min(0).max(10000000),
        currency: z.literal("USD"),
        available: z.boolean(),
        stripePrice: z.preprocess(
          (v) => (v === "" ? undefined : v),
          z
            .string()
            .regex(/^price_[a-zA-Z0-9]+$/)
            .optional(),
        ),
      }),
    )
    .min(1)
    .max(30),
});
const question = z.object({
  id: slug,
  label: text.max(200),
  choices: z
    .array(z.tuple([slug, text.max(100), text.max(150)]))
    .min(2)
    .max(6),
});
export const contentSchemas = {
  fragranceFeatures: z
    .array(
      z.object({
        kind: z.enum(["brand", "product"]),
        target: slug,
        image: z.union([image, z.literal("")]),
        focus: z.enum(["top", "center", "bottom"]),
        after: z.number().int().min(0).max(10000),
      }),
    )
    .max(8),
  settings: z.object({
    announcement: text.max(200),
    opening: text.max(250),
    city: text.max(150),
    address: text.max(500),
    hours: text.max(500),
  }),
  faq: z.array(z.object({ question: text.max(250), answer: text })).max(100),
  home: z.object({
    eyebrow: text.max(200),
    title: text.max(100),
    italic: text.max(100),
    description: text.max(1000),
    teaImage: image,
    scentImage: image,
    seoTitle: text.max(100),
    seoDescription: text.max(300),
  }),
  about: z.object({ title: text.max(100), body: text, image }),
  homeEditorial: z.object({
    meetingTitle: text.max(250),
    meetingItalic: text.max(150),
    meetingBody: text,
    meetingSecondBody: text,
    teaTitle: text.max(150),
    teaItalic: text.max(150),
    scentTitle: text.max(150),
    scentItalic: text.max(150),
    discoveryTitle: text.max(150),
    discoveryItalic: text.max(150),
    discoveryBody: text,
    visitTitle: text.max(150),
    visitItalic: text.max(150),
    visitBody: text,
    visitImage: image,
    visitCaption: text.max(500),
  }),
  flags: z.object({
    reservations: z.boolean(),
    ceremonies: z.boolean(),
    dining: z.boolean(),
    expandedCollections: z.boolean(),
    approvedPolicies: z.boolean(),
  }),
  brands: z
    .array(
      z.object({
        slug,
        name: text.max(100),
        subtitle: text.max(200),
        story: text,
        image,
        demo: z.boolean(),
      }),
    )
    .max(100),
  menu: z
    .array(
      z.object({
        name: text.max(100),
        detail: text.max(500),
        price: text.max(50),
        category: text.max(80).optional(),
      }),
    )
    .max(100),
  quiz: z
    .array(question)
    .length(6)
    .refine(
      (q) => new Set(q.map((v) => v.id)).size === q.length,
      "Question IDs must be unique",
    ),
  policies: z.object({
    shipping: text,
    returns: text,
    privacy: text,
    terms: text,
  }),
  sections: z
    .array(
      z.object({
        slug,
        title: text.max(150),
        body: text,
        image,
        enabled: z.boolean(),
        seoDescription: text.max(300),
      }),
    )
    .max(50)
    .refine(
      (sections) =>
        sections.every(
          (s) =>
            ![
              "matcha",
              "fragrance",
              "products",
              "shop",
              "about",
              "cart",
              "checkout",
              "discovery",
              "reservations",
              "contact",
              "faq",
              "shipping",
              "returns",
              "privacy",
              "terms",
              "order",
              "admin",
              "api",
              "collections",
            ].includes(s.slug),
        ),
      "Use a section slug that does not conflict with a built-in page",
    ),
};
export const reservationSchema = z.object({
  slotId: z.string().uuid(),
  name: text.max(120),
  email: z.string().trim().email().toLowerCase().max(254),
  guests: z.number().int().min(1).max(8),
  website: z.string().max(0).optional(),
});
export const slotSchema = z.object({
  id: z.string().uuid().optional(),
  title: text.max(150),
  starts: z.string().datetime(),
  capacity: z.number().int().min(1).max(200),
  enabled: z.boolean(),
});
