import Link from "next/link";
import type { Item } from "@/lib/catalog";
import { ProductCard } from "@/components/shared/store";

export function Home({ products }: { products: Item[] }) {
  // Featured products use in-stock catalog items, with fragrance first and one tea slot.
  const available = products.filter((product) =>
    product.variants.some((variant) => variant.available),
  );
  const featuredTea = available.find(
    (product) => product.category === "matcha",
  );
  const featured = [
    ...available
      .filter((product) => product.category === "fragrance")
      .slice(0, 3),
    ...(featuredTea ? [featuredTea] : []),
  ];
  for (const product of available) {
    if (featured.length === 4) break;
    if (!featured.includes(product)) featured.push(product);
  }

  const preview = products.some((product) => product.demo);

  return (
    <main id="main">
      {/* Landing artwork. The lid outlines align with the original brass-case image. */}
      <section className="brass-hero" aria-labelledby="home-title">
        <h1 id="home-title" className="sr-only">
          Kairos, Tea &amp; Fragrance
        </h1>
        <div className="brass-art" aria-hidden="true">
          <div className="brass-photo" />
          <div className="brass-lid brass-lid-left" />
          <div className="brass-lid brass-lid-right" />
          <svg className="brass-seams" viewBox="0 0 1672 941" fill="none">
            <defs>
              <clipPath id="brass-silhouette" clipPathUnits="objectBoundingBox">
                <path
                  transform="scale(0.000598086 0.001062699)"
                  d="M515 628 C516 619 520 605 523 595 L621 313 C626 294 638 289 653 295 C677 261 718 247 753 247 C795 247 833 262 862 290 C896 270 937 265 977 276 C1020 286 1055 313 1065 352 C1083 342 1098 358 1095 373 L1034 672 C1031 696 1020 707 997 705 C978 729 942 741 899 741 C804 746 659 723 596 698 C567 686 550 668 545 648 C528 657 512 646 515 628 Z"
                />
              </clipPath>
            </defs>
            <path
              className="brass-seam brass-seam-left"
              d="M598 430C651 390 735 382 822 446"
            />
            <path
              className="brass-seam brass-seam-right"
              d="M823 446C888 416 983 434 1053 464"
            />
          </svg>
        </div>
        {/* Homepage destinations. Edit the labels or links here. */}
        <div className="brass-entrances">
          <Link className="brass-entry brass-entry-matcha" href="/matcha">
            <span>Cafe</span>
          </Link>
          <Link className="brass-entry brass-entry-fragrance" href="/fragrance">
            <span>Fragrance</span>
          </Link>
        </div>
      </section>

      {/* Featured shopping row. Product names, prices, and images come from the catalog. */}
      <section className="home-products" aria-labelledby="featured-title">
        <div className="shop-section-heading">
          <h2 id="featured-title">Featured products</h2>
          <Link className="shop-text-link" href="/shop">
            Shop all products
          </Link>
        </div>
        {preview && (
          <p className="shop-demo">
            Preview catalog. Products, imagery, and prices are illustrative.
          </p>
        )}
        {featured.length ? (
          <div className="home-product-grid">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} editorial />
            ))}
          </div>
        ) : (
          <p>Products will appear here as they become available.</p>
        )}
      </section>
    </main>
  );
}
