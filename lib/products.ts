export type Product = {
  id: string;
  name: string;
  maker: string;
  category: "Fragrance" | "Tea & ritual";
  image: string;
  alt: string;
  descriptor: string;
  description: string;
  details: string[];
};
export const products: Product[] = [
  {
    id: "gyokuro",
    name: "Gyokuro",
    maker: "Tada Parfumeur",
    category: "Fragrance",
    image: "gyokuro-studio.webp",
    alt: "Gyokuro fragrance by Tada Parfumeur, a glass bottle with a sculptural black cap",
    descriptor: "A tea moment, held in scent.",
    description:
      "The quiet connection between scent and tea, expressed through a single beautifully considered object. Gyokuro anchors this illustrative fragrance edit.",
    details: [
      "Eau de parfum",
      "Featured fragrance",
      "Product selection shown for concept purposes",
    ],
  },
  {
    id: "roasted-green-tea",
    name: "Roasted Green Tea",
    maker: "J-Scent",
    category: "Fragrance",
    image: "roasted-green-tea.webp",
    alt: "Roasted Green Tea eau de parfum by J-Scent",
    descriptor: "Another way to encounter tea.",
    description:
      "A different expression of the tea-inspired fragrance collection. Presented alongside Gyokuro to invite a slower, more personal discovery of scent.",
    details: [
      "Eau de parfum",
      "Featured fragrance",
      "Product selection shown for concept purposes",
    ],
  },
  {
    id: "matcha-ritual",
    name: "The Matcha Ritual",
    maker: "A KAIROS experience study",
    category: "Tea & ritual",
    image: "ritual.webp",
    alt: "Freshly whisked matcha in a handmade ceramic bowl on sunlit travertine",
    descriptor: "Whisk. Pause. Be here.",
    description:
      "A study in the small gestures that make a moment feel different: the vessel, the water, the whisk, and your undivided attention. An illustrative tea experience, with the final offering to be defined.",
    details: [
      "Tea & considered vessels",
      "Illustrative experience",
      "Final tea and object selection to be confirmed",
    ],
  },
];
