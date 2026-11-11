import type { Metadata } from "next";
import { SiteHeader, ConceptBar, SiteFooter } from "@/components/navigation";
import { Arrow, Photo } from "@/components/visuals";
import { Collection } from "@/components/collection";
import "./two.css";
export const metadata: Metadata = { title: "A New Ritual — Concept 02" };
export default function ConceptTwo() {
  return (
    <div className="concept-two" id="top">
      <SiteHeader theme="two" />
      <main id="main">
        <section className="two-hero" aria-labelledby="hero-title">
          <div className="two-hero-heading">
            <div className="two-hero-overline">
              <span className="eyebrow">A NEW RITUAL, BY KAIROS</span>
              <span>SCENT / TEA / EVERYDAY EXTRAORDINARY</span>
            </div>
            <h1 id="hero-title">
              MAKE THE
              <br />
              <span>MOMENT.</span>
              <i className="moment-spark" aria-hidden="true">
                ✳
              </i>
            </h1>
          </div>
          <div className="two-hero-bottom">
            <div className="two-hero-copy">
              <p>
                Tradition, reimagined
                <br />
                for the present.
              </p>
              <span>
                Fragrances with feeling.
                <br />
                Tea with intention. A little time for you.
              </span>
              <a className="two-button" href="#collection">
                Find your new ritual <Arrow diagonal />
              </a>
            </div>
            <div className="two-product-stage">
              <span className="stage-label">IN THE SPOTLIGHT / 001</span>
              <Photo
                src="gyokuro-studio.webp"
                alt="Gyokuro perfume by Tada Parfumeur, lit by bright afternoon sunshine"
                priority
              />
              <span className="round-sticker">
                A LITTLE
                <br />
                PAUSE.
                <br />A LOT OF
                <br />
                FEELING.
              </span>
              <a href="#collection" className="stage-caption">
                <span>
                  Gyokuro<span>Tada Parfumeur / Eau de parfum</span>
                </span>
                <Arrow diagonal />
              </a>
            </div>
          </div>
        </section>
        <div className="two-ticker" aria-label="Scent, sip, slow down">
          <div aria-hidden="true">
            <span>SCENT.</span>
            <span>✳</span>
            <span>SIP.</span>
            <span>✳</span>
            <span>SLOW DOWN.</span>
            <span>✳</span>
            <span>SCENT.</span>
            <span>✳</span>
            <span>SIP.</span>
            <span>✳</span>
            <span>SLOW DOWN.</span>
            <span>✳</span>
          </div>
        </div>
        <section id="collection" className="two-collection section-pad">
          <div className="section-heading">
            <div>
              <span className="eyebrow">01 / THE COLLECTION</span>
              <h2>
                Your next
                <br />
                <span>good thing.</span>
              </h2>
            </div>
            <p>
              Tea-inspired scents.
              <br />
              Objects with intention.
              <br />
              Follow your senses.
            </p>
          </div>
          <Collection theme="two" />
        </section>
        <section id="philosophy" className="two-philosophy">
          <div className="two-philosophy-graphic" aria-hidden="true">
            <div className="graphic-circle circle-a" />
            <div className="graphic-circle circle-b" />
            <span>K</span>
            <span className="graphic-caption">
              THE RIGHT MOMENT IS THIS ONE.
            </span>
          </div>
          <div className="two-philosophy-copy">
            <span className="eyebrow">02 / DISCOVER KAIROS</span>
            <h2>
              Less autopilot.
              <br />
              <em>More feeling.</em>
            </h2>
            <p>
              Kairos means the right moment. We think it can be found in the
              everyday: a fragrance that feels like you, a perfectly whisked
              tea, a small discovery worth stopping for.
            </p>
            <p>
              We bring tea culture and independent fragrance into the same
              conversation. Rooted in craft. Open to something new.
            </p>
            <a className="text-link" href="#ritual">
              Find the connection <Arrow diagonal />
            </a>
          </div>
        </section>
        <section id="ritual" className="two-ritual section-pad">
          <div className="two-ritual-heading">
            <span className="eyebrow">03 / THE RITUAL, REIMAGINED</span>
            <h2>
              Same care.
              <br />
              <span>New energy.</span>
            </h2>
            <p>
              Centuries of intention.
              <br />
              Your own way to experience it.
            </p>
          </div>
          <div className="two-ritual-visual">
            <Photo
              src="ritual.webp"
              alt="Vivid green matcha in a cream ceramic bowl with a bamboo whisk on sunlit stone"
            />
            <span className="ritual-sticker">
              TAKE
              <br />
              YOUR
              <br />
              TIME. ↗
            </span>
          </div>
          <div className="two-ritual-steps">
            <div>
              <span>01</span>
              <h3>Follow the scent.</h3>
              <p>
                Start with curiosity. Find the fragrance that makes you feel
                something.
              </p>
            </div>
            <div>
              <span>02</span>
              <h3>Meet the ritual.</h3>
              <p>
                A bowl, a whisk, a little attention. Simple gestures,
                beautifully considered.
              </p>
            </div>
            <div>
              <span>03</span>
              <h3>Make it yours.</h3>
              <p>
                A quiet pause or a shared discovery. There is room for your kind
                of moment.
              </p>
            </div>
          </div>
        </section>
        <section id="visit" className="two-visit">
          <div className="two-visit-image">
            <Photo
              src="interior.webp"
              alt="Imagined KAIROS boutique: warm architectural light, a stone counter, and fragrance displays"
            />
            <span className="atmosphere-caption">
              GENERATED ATMOSPHERE STUDY / A CONCEPT FOR THE SPACE
            </span>
          </div>
          <div className="two-visit-copy">
            <span className="eyebrow">04 / INSIDE KAIROS</span>
            <h2>
              COME FOR
              <br />
              THE SCENT.
              <br />
              <span>
                STAY FOR
                <br />
                THE MOMENT.
              </span>
            </h2>
            <p>
              A space for finding your next favorite fragrance, sharing tea, and
              taking a little time for yourself.
            </p>
            <a className="two-button" href="#collection">
              Explore what’s inside <Arrow diagonal />
            </a>
            <span className="visit-note">
              Location and visit details to be confirmed.
            </span>
          </div>
        </section>
      </main>
      <SiteFooter theme="two" />
      <ConceptBar active="two" />
    </div>
  );
}
