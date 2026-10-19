import "./presentation.css";

import { Arrow, MomentMark, Photo } from "@/components/visuals";
export default function Exploration() {
  return (
    <main id="main" className="exploration">
      <header className="exploration-header">
        <a href="/" className="exploration-brand">
          KAIROS<span>A MOMENT, CONSIDERED.</span>
        </a>
        <span className="eyebrow">Digital experience exploration</span>
        <a className="exploration-index" href="#directions">
          View the directions <Arrow diagonal />
        </a>
      </header>
      <section className="exploration-intro">
        <div>
          <span className="eyebrow">
            A creative exploration for Lee / 01—02
          </span>
          <h1>
            Two ways to meet
            <br />
            the <em>moment.</em>
          </h1>
        </div>
        <div className="exploration-intro-copy">
          <p>
            One considered world of fragrance, tea, and ritual. Two distinct
            ways to experience it.
          </p>
          <span>
            Explore each direction. Find the feeling that belongs to KAIROS.
          </span>
        </div>
      </section>
      <section
        id="directions"
        className="direction-grid"
        aria-label="Explore the two creative directions"
      >
        <article className="direction-card">
          <a
            href="/concept-one"
            className="direction-preview preview-one"
            aria-label="Explore Concept 01, The Art of Time"
          >
            <Photo
              src="gyokuro-matcha.webp"
              alt="Gyokuro perfume against dark stone and scattered matcha powder"
              priority
            />
            <div className="preview-shade" />
            <div className="preview-nav">
              <span>KAIROS</span>
              <span>THE ART OF TIME</span>
            </div>
            <MomentMark />
            <div className="preview-one-copy">
              <span>TIME, BEAUTIFULLY SPENT.</span>
              <h2>
                The Art
                <br />
                of <em>Time.</em>
              </h2>
              <span className="preview-action">
                Enter the moment <Arrow />
              </span>
            </div>
            <span className="preview-corner">
              01 / A QUIETER KIND OF LUXURY
            </span>
          </a>
          <div className="direction-meta">
            <div>
              <span className="eyebrow">Concept 01</span>
              <h3>The Art of Time</h3>
              <p>Quiet luxury / Ritual / Timeless</p>
            </div>
            <a
              href="/concept-one"
              className="direction-button"
              aria-label="Explore The Art of Time"
            >
              <Arrow diagonal />
            </a>
          </div>
          <p className="direction-description">
            An intimate, cinematic world. Editorial typography, dark stone, and
            warm light invite you to slow down and discover scent as a ritual.
          </p>
          <div
            className="palette palette-one"
            aria-label="Palette: charcoal, bronze, ivory, muted matcha"
          >
            <i />
            <i />
            <i />
            <i />
            <span>Considered. Intimate. Enduring.</span>
          </div>
        </article>
        <article className="direction-card">
          <a
            href="/concept-two"
            className="direction-preview preview-two"
            aria-label="Explore Concept 02, A New Ritual"
          >
            <div className="preview-nav">
              <span>KAIROS</span>
              <span>A NEW RITUAL ↗</span>
            </div>
            <div className="preview-two-type">
              MAKE
              <br />
              THE
              <br />
              <em>MOMENT.</em>
            </div>
            <Photo
              src="gyokuro-studio.webp"
              alt="Gyokuro perfume photographed in bright natural light"
              priority
            />
            <span className="preview-sticker">
              GOOD
              <br />
              THINGS
              <br />
              TAKE TIME.
            </span>
            <span className="preview-two-bottom">
              SCENT. TEA. A LITTLE EVERYDAY EXTRAORDINARY. <Arrow />
            </span>
          </a>
          <div className="direction-meta">
            <div>
              <span className="eyebrow">Concept 02</span>
              <h3>A New Ritual</h3>
              <p>Contemporary / Expressive / Modern</p>
            </div>
            <a
              href="/concept-two"
              className="direction-button"
              aria-label="Explore A New Ritual"
            >
              <Arrow diagonal />
            </a>
          </div>
          <p className="direction-description">
            A confident, contemporary point of view. Bold type, vivid green, and
            tactile product photography make time for a new kind of everyday
            ritual.
          </p>
          <div
            className="palette palette-two"
            aria-label="Palette: cream, matcha, forest, pink"
          >
            <i />
            <i />
            <i />
            <i />
            <span>Fresh. Expressive. Unexpected.</span>
          </div>
        </article>
      </section>
      <section className="exploration-note">
        <span className="eyebrow">The shared thread</span>
        <p>
          Fragrance leads.
          <br />
          <em>Tea sets the rhythm.</em>
        </p>
        <div>
          Both directions share the same balance: approximately 60% fragrance
          and 40% tea, ritual, and atmosphere. The products stay familiar so the
          creative language can speak for itself.
        </div>
      </section>
      <footer className="exploration-footer">
        <span>KAIROS — Digital Experience Exploration</span>
        <span>
          Preliminary design concepts · Illustrative content & atmosphere
        </span>
        <a href="#main">Back to the beginning ↑</a>
      </footer>
    </main>
  );
}
