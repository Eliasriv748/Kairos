import type { Brand } from "./catalog";
export const defaultSettings = {
  announcement: "A new meeting of tea & fragrance",
  opening: "Opening details to come",
  city: "New York City",
  address: "Address to be announced.",
  hours: "Hours to be announced.",
};
export type SiteSettings = typeof defaultSettings;
export type FragranceFeature = {
  kind: "brand" | "product";
  target: string;
  image: string;
  focus: "top" | "center" | "bottom";
  after: number;
};
export const defaultFragranceFeatures: FragranceFeature[] = [
  {
    kind: "brand",
    target: "study-01",
    image: "/assets/fragrance-editorial.webp",
    focus: "center",
    after: 0,
  },
];
export const defaultFaq = [
  {
    question: "What is Kairos?",
    answer:
      "A Japanese-inspired tea and niche fragrance boutique taking shape in New York City, from the people behind Matcha 116 and Matcha 108.",
  },
  {
    question: "Is the boutique open?",
    answer: "An opening date, address, and hours have not yet been announced.",
  },
  {
    question: "Can I buy the demo products?",
    answer:
      "No. Sample products, prices, and fictional houses demonstrate the shopping experience. They are not real inventory or announced partnerships.",
  },
  {
    question: "Can I reserve a tea ceremony?",
    answer:
      "There is no live ceremony schedule. Reservations will open only for approved dates and experiences.",
  },
  {
    question: "How does scent discovery work?",
    answer:
      "The quiz compares your preferences to editable product tags. Scent family counts three points; each other match counts one. Recommendations link to available catalog products.",
  },
  {
    question: "Where can I read shipping and return policies?",
    answer:
      "The shipping and returns pages show the current policy status. Kairos must approve those details before live checkout opens.",
  },
];
export type HomeContent = {
  eyebrow: string;
  title: string;
  italic: string;
  description: string;
  teaImage: string;
  scentImage: string;
  seoTitle: string;
  seoDescription: string;
};
export type AboutContent = { title: string; body: string; image: string };
export type Flags = {
  reservations: boolean;
  ceremonies: boolean;
  dining: boolean;
  expandedCollections: boolean;
  approvedPolicies: boolean;
};
export type MenuEntry = {
  name: string;
  detail: string;
  price: string;
  category?: string;
};
// Matcha 116's published delivery menu is the reference for the Kairos café preview.
export const matcha116Menu: MenuEntry[] = [
  {
    category: "Matcha",
    name: "Uji Matcha Tea (No Milk)",
    detail: "Uji matcha whisked with water.",
    price: "$6.87",
  },
  {
    category: "Matcha",
    name: "Uji Matcha Latte",
    detail: "Uji matcha whisked with milk.",
    price: "$7.64",
  },
  {
    category: "Matcha",
    name: "Orange Miso Matcha",
    detail: "Ceremonial matcha with orange and savory miso.",
    price: "$9.62",
  },
  {
    category: "Matcha",
    name: "Rose Matcha Latte",
    detail: "Matcha with a light floral rose flavor.",
    price: "$8.63",
  },
  {
    category: "Matcha",
    name: "Vanilla Matcha Latte",
    detail: "Matcha with a soft vanilla finish.",
    price: "$8.63",
  },
  {
    category: "Matcha",
    name: "Banana Matcha Latte",
    detail: "Matcha and milk with banana.",
    price: "$8.63",
  },
  {
    category: "Hojicha",
    name: "Roasted Hojicha Latte",
    detail: "Roasted green tea with milk.",
    price: "$7.64",
  },
  {
    category: "Hojicha",
    name: "Vanilla Hojicha Latte",
    detail: "Roasted green tea with milk and vanilla.",
    price: "$8.63",
  },
  {
    category: "Hojicha",
    name: "Rose Hojicha Latte",
    detail: "Roasted green tea with milk and a floral rose finish.",
    price: "$8.63",
  },
  {
    category: "Hojicha",
    name: "Banana Hojicha Latte",
    detail: "Roasted green tea with milk and banana.",
    price: "$8.63",
  },
];
export function menuCategory(entry: MenuEntry): string {
  if (entry.category?.trim()) return entry.category.trim();
  if (entry.name === "Whisked matcha" || entry.name === "Matcha latte")
    return "Matcha";
  if (entry.name === "Roasted tea") return "Tea";
  return "Tea counter";
}
export type HomeEditorial = {
  meetingTitle: string;
  meetingItalic: string;
  meetingBody: string;
  meetingSecondBody: string;
  teaTitle: string;
  teaItalic: string;
  scentTitle: string;
  scentItalic: string;
  discoveryTitle: string;
  discoveryItalic: string;
  discoveryBody: string;
  visitTitle: string;
  visitItalic: string;
  visitBody: string;
  visitImage: string;
  visitCaption: string;
};
export type FutureSection = {
  slug: string;
  title: string;
  body: string;
  image: string;
  enabled: boolean;
  seoDescription: string;
};
export type SiteContent = {
  home: HomeContent;
  about: AboutContent;
  flags: Flags;
  brands: Brand[];
};
