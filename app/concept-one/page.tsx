import type { Metadata } from "next";
import { SiteHeader, ConceptBar, SiteFooter } from "@/components/navigation";
import { Arrow, MomentMark, Photo } from "@/components/visuals";
import { Collection } from "@/components/collection";
import "./one.css";
export const metadata: Metadata = { title: "The Art of Time — Concept 01" };
export default function ConceptOne() {
  return (
    <div className="concept-one" id="top">
      <SiteHeader theme="one" />
      <main id="main">
        <section className="one-hero" aria-labelledby="hero-title">
          <Photo
            src="gyokuro-matcha.webp"
            alt="Gyokuro perfume resting on dark stone surrounded by vibrant matcha powder"
            className="one-hero-photo"
            priority
            sizes="100vw"
          />
          <div className="one-hero-shade" />
          <MomentMark className="hero-clock" />
          <div className="one-hero-content">
            <span className="eyebrow">
              Fragrance, tea & the beauty of slowing down
            </span>
            <h1 id="hero-title">
              The art of
              <br />
              the <em>moment.</em>
            </h1>
            <p>
              A space devoted to scent, ritual,
              <br />
              and the beauty of time well spent.
            </p>
            <a className="one-button" href="#collection">
              Discover the collection <Arrow />
            </a>
          </div>
          <div className="one-hero-bottom">
            <span>TIME, BEAUTIFULLY SPENT.</span>
            <a href="#philosophy">
              A moment to explore <span>↓</span>
            </a>
            <span>FEATURING GYOKURO / TADA PARFUMEUR</span>
          </div>
        </section>
        <section id="philosophy" className="one-philosophy section-pad">
          <div className="one-section-index">
            <span className="eyebrow">01 — The philosophy</span>
            <MomentMark />
          </div>
          <div className="one-philosophy-copy">
            <h2>
              Not every moment
              <br />
              is measured.
              <br />
              <em>Some are felt.</em>
            </h2>
            <div className="one-philosophy-body">
              <p>
                Kairos is the right moment. The pause that becomes meaningful.
                The encounter that stays with you.
              </p>
              <p>
                We bring together expressive fragrances, the intimacy of tea,
                and objects chosen with care. An invitation to notice more, and
                hurry less.
              </p>
            </div>
            <a className="text-link" href="#ritual">
              Discover our rituals <Arrow />
            </a>
          </div>
        </section>
        <section id="collection" className="one-collection section-pad">
          <div className="section-heading">
            <div>
              <span className="eyebrow">02 — The considered collection</span>
              <h2>
                Objects of <em>attention.</em>
              </h2>
            </div>
            <p>
              A scent to return to.
              <br />A ritual to make your own.
            </p>
          </div>
          <Collection theme="one" />
        </section>
        <section id="ritual" className="one-ritual">
          <Photo
            src="ritual.webp"
            alt="A handmade bowl of matcha and a bamboo whisk in warm sunlight"
            className="one-ritual-image"
          />
          <div className="one-ritual-copy">
            <span className="eyebrow">03 — The ritual</span>
            <span className="one-small-orbit" aria-hidden="true">
              ◌
            </span>
            <h2>
              A fragrance unfolds.
              <br />A tea is whisked.
              <br />
              <em>A moment opens.</em>
            </h2>
            <p>
              Both begin with attention. The first impression of a scent. The
              warmth of a bowl. A little time given to something beautifully
              made.
            </p>
            <p>At KAIROS, discovery is a ritual in itself.</p>
            <a className="text-link" href="#visit">
              Make time for the experience <Arrow />
            </a>
          </div>
        </section>
        <section id="space" className="one-space">
          <Photo
            src="interior.webp"
            alt="Concept atmosphere: a softly lit boutique with a dark stone counter, fragrance bottles, and ceramic vessels"
            sizes="100vw"
          />
          <div className="one-space-shade" />
          <div className="one-space-copy">
            <span className="eyebrow">04 — The space</span>
            <h2>
              A quieter
              <br />
              <em>kind of luxury.</em>
            </h2>
            <p>
              Stone, shadow, and the warmth of a welcome.
              <br />
              An imagined setting for unhurried discovery.
            </p>
          </div>
          <span className="atmosphere-caption">
            KAIROS / ATMOSPHERE STUDY · GENERATED CONCEPT IMAGE
          </span>
        </section>
        <section id="visit" className="one-visit section-pad">
          <span className="eyebrow">05 — Experience KAIROS</span>
          <MomentMark />
          <h2>
            Some things are
            <br />
            better <em>experienced.</em>
          </h2>
          <p>Find a fragrance. Share a tea. Stay with the moment.</p>
          <a className="one-button" href="#collection">
            Begin with the collection <Arrow />
          </a>
          <span className="visit-note">
            Visit information will be introduced as the boutique takes shape.
          </span>
        </section>
      </main>
      <SiteFooter theme="one" />
      <ConceptBar active="one" />
    </div>
  );
}
