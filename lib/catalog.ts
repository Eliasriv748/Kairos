export type Variant = {
  id: string;
  name: string;
  price: number;
  currency: string;
  available: boolean;
  stripePrice?: string;
};
export type Item = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: "matcha" | "fragrance";
  family: string;
  description: string;
  notes: string[];
  image: string;
  variants: Variant[];
  demo: boolean;
  tags: string[];
};
export type Brand = {
  slug: string;
  name: string;
  subtitle: string;
  story: string;
  image: string;
  demo: boolean;
};
// Demo fragrance houses. House records are editable in Admin → Content.
export const sampleBrands: Brand[] = [
  {
    slug: "study-01",
    name: "Study No. 01",
    subtitle: "The green hour",
    story:
      "A fictional fragrance house exploring the space between a leaf and a memory. Green tea, fresh stems, and soft woods form an intimate opening chapter. This editorial demonstrates how a future partner can have a distinct voice within Kairos.",
    image: "/assets/placeholder.svg",
    demo: true,
  },
  {
    slug: "study-02",
    name: "Study No. 02",
    subtitle: "After the embers",
    story:
      "A fictional collection composed around warmth: roasted leaves, dry woods, and the trace of smoke. An example of the slower, atmospheric stories we hope to share. No brand partnership is implied.",
    image: "/assets/placeholder.svg",
    demo: true,
  },
];
// Demo catalog fixtures. Live Shopify products are edited in Shopify.
export const sampleProducts: Item[] = [
  {
    id: "tea-01",
    slug: "first-whisk",
    name: "First Whisk",
    brand: "Kairos tea study",
    category: "matcha",
    family: "green",
    description:
      "A sample matcha offering with a soft, vegetal profile. Whisk with warm water and take a little time. Origin, grade, ingredients, and final selection will be confirmed before sale.",
    notes: ["Fresh leaf", "Gentle sweetness", "Soft finish"],
    image: "/assets/placeholder.svg",
    variants: [
      {
        id: "tea-01-30",
        name: "30 g tin",
        price: 2800,
        currency: "USD",
        available: true,
      },
      {
        id: "tea-01-60",
        name: "60 g tin",
        price: 4800,
        currency: "USD",
        available: true,
      },
    ],
    demo: true,
    tags: ["green", "matcha", "calm", "daily", "soft", "fresh"],
  },
  {
    id: "tea-02",
    slug: "evening-roast",
    name: "Evening Roast",
    brand: "Kairos tea study",
    category: "matcha",
    family: "woody",
    description:
      "A fictional roasted tea for an unhurried evening. A menu study, with final sourcing and ingredients to be approved.",
    notes: ["Roasted leaf", "Toasted grain", "Warm finish"],
    image: "/assets/placeholder.svg",
    variants: [
      {
        id: "tea-02-50",
        name: "50 g pouch",
        price: 2200,
        currency: "USD",
        available: true,
      },
    ],
    demo: true,
    tags: ["woody", "hojicha", "warm", "evening", "soft"],
  },
  {
    id: "scent-01",
    slug: "green-hour",
    name: "The Green Hour",
    brand: "Study No. 01",
    category: "fragrance",
    family: "green",
    description:
      "An imagined tea-inspired composition. Fresh stems give way to green tea and a quiet skin-like finish. A fictional product for exploring the Kairos shopping experience.",
    notes: ["Green tea", "Fresh stems", "Soft musk"],
    image: "/assets/placeholder.svg",
    variants: [
      {
        id: "scent-01-50",
        name: "50 ml · eau de parfum",
        price: 14000,
        currency: "USD",
        available: true,
      },
      {
        id: "scent-01-2",
        name: "2 ml · discovery sample",
        price: 800,
        currency: "USD",
        available: true,
      },
    ],
    demo: true,
    tags: ["green", "matcha", "calm", "daily", "soft", "fresh"],
  },
  {
    id: "scent-02",
    slug: "slow-embers",
    name: "Slow Embers",
    brand: "Study No. 02",
    category: "fragrance",
    family: "woody",
    description:
      "A fictional study in roasted tea and dry cedar. Warm without weight, composed for the hours when the city begins to soften.",
    notes: ["Roasted tea", "Cedar", "Amber"],
    image: "/assets/placeholder.svg",
    variants: [
      {
        id: "scent-02-50",
        name: "50 ml · eau de parfum",
        price: 16500,
        currency: "USD",
        available: true,
      },
      {
        id: "scent-02-2",
        name: "2 ml · discovery sample",
        price: 900,
        currency: "USD",
        available: false,
      },
    ],
    demo: true,
    tags: ["woody", "hojicha", "warm", "evening", "intense", "smoky"],
  },
  {
    id: "scent-03",
    slug: "white-petal",
    name: "White Petal",
    brand: "Study No. 01",
    category: "fragrance",
    family: "floral",
    description:
      "An illustrative meeting of jasmine tea and pale petals. Light, open, and quietly expressive. Not an available commercial fragrance.",
    notes: ["Jasmine tea", "White petals", "Rice steam"],
    image: "/assets/placeholder.svg",
    variants: [
      {
        id: "scent-03-50",
        name: "50 ml · eau de parfum",
        price: 15000,
        currency: "USD",
        available: true,
      },
    ],
    demo: true,
    tags: ["floral", "jasmine", "uplifted", "occasion", "soft", "fresh"],
  },
];
// Shared price selection for cards and filters. Prices are stored in cents.
export function productPrice(product: Item): Variant | undefined {
  const first =
    product.variants.find((variant) => variant.available) ??
    product.variants[0];
  if (!first?.available) return first;

  return product.variants.reduce(
    (lowest, variant) =>
      variant.available &&
      variant.currency === first.currency &&
      variant.price < lowest.price
        ? variant
        : lowest,
    first,
  );
}
export const money = (amount: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    amount / 100,
  );
// Starting quiz copy and the tags used for recommendations.
export const quizQuestions = [
  {
    id: "family",
    label: "Which landscape draws you in?",
    choices: [
      ["green", "Fresh leaves", "Green, crisp, alive"],
      ["woody", "Quiet woods", "Warm, grounded, textured"],
      ["floral", "An open garden", "Soft, luminous, floral"],
    ],
  },
  {
    id: "tea",
    label: "What is in your cup?",
    choices: [
      ["matcha", "Matcha", "Deep green and gently sweet"],
      ["hojicha", "Hojicha", "Roasted and comforting"],
      ["jasmine", "Jasmine tea", "Delicate and fragrant"],
    ],
  },
  {
    id: "mood",
    label: "How would you like to feel?",
    choices: [
      ["calm", "Collected", "A little more stillness"],
      ["warm", "Grounded", "A familiar kind of warmth"],
      ["uplifted", "Open", "Lightness and possibility"],
    ],
  },
  {
    id: "occasion",
    label: "When is this moment?",
    choices: [
      ["daily", "Every day", "A ritual of my own"],
      ["evening", "After hours", "When the pace slows"],
      ["occasion", "An occasion", "Something to remember"],
    ],
  },
  {
    id: "intensity",
    label: "How close should it stay?",
    choices: [
      ["soft", "Close to the skin", "A quiet presence"],
      ["intense", "Leave an impression", "A little more depth"],
    ],
  },
  {
    id: "preference",
    label: "One final inclination.",
    choices: [
      ["fresh", "Fresh and airy", "Space to breathe"],
      ["smoky", "Warm and smoky", "Texture and character"],
    ],
  },
];
// Rank available perfumes by matching quiz answers to product tags.
export function recommend(items: Item[], answers: Record<string, string>) {
  return items
    .filter(
      (p) => p.category === "fragrance" && p.variants.some((v) => v.available),
    )
    .map((product) => ({
      product,
      score: Object.entries(answers).reduce(
        (n, [key, value]) =>
          n + (product.tags.includes(value) ? (key === "family" ? 3 : 1) : 0),
        0,
      ),
    }))
    .sort(
      (a, b) =>
        b.score - a.score || a.product.slug.localeCompare(b.product.slug),
    )
    .slice(0, 3);
}
