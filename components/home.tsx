import Link from "next/link";
import type { HomeContent } from "@/lib/content";
import { ImageSlot } from "./store";

export function Home({ content }: { content: HomeContent }) {
  return (
    <main id="main">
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
        <div className="brass-entrances">
          <Link className="brass-entry brass-entry-matcha" href="/matcha">
            <span>Matcha</span>
          </Link>
          <Link className="brass-entry brass-entry-fragrance" href="/fragrance">
            <span>Fragrance</span>
          </Link>
        </div>
      </section>

      <section
        className="home-room home-room-fragrance"
        id="fragrance"
        tabIndex={-1}
        aria-labelledby="fragrance-title"
      >
        <div>
          <h2 id="fragrance-title">Fragrance</h2>
          <p>Independent perfumes, discovered at your own pace.</p>
          <div className="home-room-links">
            <Link href="/fragrance">
              Explore fragrance <span aria-hidden="true">↗</span>
            </Link>
            <Link href="/fragrance/brands">
              Meet the houses <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
        {!content.scentImage.includes("placeholder") && (
          <ImageSlot src={content.scentImage} alt="Fragrance at Kairos" />
        )}
      </section>

      <section
        className="home-room home-room-matcha"
        id="matcha"
        tabIndex={-1}
        aria-labelledby="matcha-title"
      >
        <div>
          <h2 id="matcha-title">Matcha &amp; Tea</h2>
          <p>Ceremonial matcha, tea, and the café at Kairos.</p>
          <div className="home-room-links">
            <Link href="/matcha">
              Explore matcha &amp; tea <span aria-hidden="true">↗</span>
            </Link>
            <Link href="/matcha/menu">
              View the tea menu <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
        {!content.teaImage.includes("placeholder") && (
          <ImageSlot src={content.teaImage} alt="Tea at Kairos" />
        )}
      </section>

      <section
        className="home-room home-room-about"
        id="about"
        tabIndex={-1}
        aria-labelledby="about-title"
      >
        <div>
          <h2 id="about-title">About Kairos</h2>
          <p>A New York house for tea and fragrance.</p>
          <div className="home-room-links">
            <Link href="/about">
              Our story <span aria-hidden="true">↗</span>
            </Link>
            <a href="#main">
              Back to top <span aria-hidden="true">↑</span>
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
