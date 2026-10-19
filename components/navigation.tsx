"use client";

import { useState } from "react";
import { Arrow, MomentMark } from "./visuals";
export function SiteHeader({ theme }: { theme: "one" | "two" }) {
  const [open, setOpen] = useState(false);
  return (
    <header className={`site-header header-${theme}`}>
      <a href={`/concept-${theme}`} className="brand" aria-label="KAIROS home">
        {theme === "one" && <MomentMark />}KAIROS
        <span>
          {theme === "one"
            ? "FRAGRANCE · TEA · RITUAL"
            : "SCENT. TEA. GOOD TIME."}
        </span>
      </a>
      <button
        className="menu-toggle"
        aria-expanded={open}
        aria-controls="site-nav"
        onClick={() => setOpen(!open)}
      >
        {open ? "Close −" : "Menu +"}
      </button>
      <nav
        id="site-nav"
        className={open ? "is-open" : ""}
        aria-label="Main navigation"
      >
        {[
          ["Collection", "collection"],
          ["Our philosophy", "philosophy"],
          ["The ritual", "ritual"],
        ].map(([label, id]) => (
          <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
        <a className="nav-visit" href="#visit" onClick={() => setOpen(false)}>
          Experience KAIROS <Arrow diagonal />
        </a>
      </nav>
    </header>
  );
}
export function ConceptBar({ active }: { active: "one" | "two" }) {
  return (
    <nav className="concept-bar" aria-label="Switch creative direction">
      <a className="compare-link" href="/">
        All concepts <span>↗</span>
      </a>
      <span className="bar-divider" />
      <a
        href="/concept-one"
        className={active === "one" ? "active" : ""}
        aria-current={active === "one" ? "page" : undefined}
      >
        <span className="concept-dot dark-dot" />
        01<span className="bar-title">The Art of Time</span>
      </a>
      <a
        href="/concept-two"
        className={active === "two" ? "active" : ""}
        aria-current={active === "two" ? "page" : undefined}
      >
        <span className="concept-dot green-dot" />
        02<span className="bar-title">A New Ritual</span>
      </a>
    </nav>
  );
}
export function SiteFooter({ theme }: { theme: "one" | "two" }) {
  return (
    <footer className={`site-footer footer-${theme}`}>
      <div className="footer-top">
        <a className="footer-brand" href="#top">
          KAIROS
        </a>
        <p>Fragrance. Tea. The right moment.</p>
        <a href="#top">Back to the present ↑</a>
      </div>
      <div className="footer-bottom">
        <span>Design exploration · Concept 0{theme === "one" ? "1" : "2"}</span>
        <span>
          Illustrative collection & atmosphere · Details to be confirmed
        </span>
        <a href="/">Return to concepts ↗</a>
      </div>
    </footer>
  );
}
