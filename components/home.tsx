import Link from "next/link";
import type { Item } from "@/lib/catalog";
import type { HomeContent } from "@/lib/content";
import { ImageSlot, ProductCard } from "./store";

export function Home({
  content,
  products,
}: {
  content: HomeContent;
  products: Item[];
}) {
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
  const heroImage = content.scentImage.includes("placeholder")
    ? preview
      ? "/assets/fragrance-editorial.webp"
      : (featured.find((product) => !product.image.includes("placeholder"))
          ?.image ?? "/assets/brass-case.webp")
    : content.scentImage;

  return (
    <main id="main" className="shop-home">
      <section
        className="shop-hero shop-container"
        aria-labelledby="home-title"
      >
        <div className="shop-hero-copy">
          <h1 id="home-title">
            Independent fragrance
            <br />
            &amp; Japanese tea
          </h1>
          <p>
            Explore perfumes from independent houses, matcha, and tea to enjoy
            at home.
          </p>
          <div className="shop-hero-actions">
            <Link href="/fragrance">Shop fragrance</Link>
            <Link href="/matcha/products">Shop matcha &amp; tea</Link>
          </div>
        </div>
        <ImageSlot
          src={heroImage}
          alt=""
          priority
          sizes="(max-width: 760px) 92vw, (max-width: 1480px) 52vw, 770px"
        />
      </section>

      <section
        className="shop-container home-products"
        aria-labelledby="featured-title"
      >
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

      <div className="shop-container shop-discover" aria-label="Explore Kairos">
        <section>
          <h2>Discover the houses</h2>
          <p>Browse the fragrance bookcase or take the scent quiz.</p>
          <div>
            <Link className="shop-text-link" href="/fragrance#bookcase">
              Browse the bookcase
            </Link>
            <Link className="shop-text-link" href="/discovery">
              Find your scent
            </Link>
          </div>
        </section>
        <section>
          <h2>Visit the tea counter</h2>
          <p>Explore the café’s matcha and tea menu.</p>
          <Link className="shop-text-link" href="/matcha">
            View café menu
          </Link>
        </section>
      </div>

      <section
        className="shop-container shop-story"
        aria-labelledby="story-title"
      >
        <ImageSlot
          src={
            content.teaImage.includes("placeholder")
              ? "/assets/brass-case.webp"
              : content.teaImage
          }
          alt=""
          sizes="(max-width: 760px) 92vw, 46vw"
        />
        <div>
          <h2 id="story-title">About Kairos</h2>
          <p>
            A New York boutique bringing together Japanese tea and independent
            perfumery.
          </p>
          <Link className="shop-text-link" href="/about">
            Our story
          </Link>
        </div>
      </section>
    </main>
  );
}
