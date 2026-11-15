"use client";

import { useEffect, useRef, useState } from "react";
import { coinTiers } from "./coin-shape";
import type { CoinScene } from "./coin-scene";

export function Coin() {
  const mount = useRef<HTMLDivElement>(null);
  const scene = useRef<CoinScene | null>(null);
  const [ready, setReady] = useState(false);
  const hover = useRef(-1);
  const focus = useRef(-1);
  const select = () =>
    scene.current?.select(focus.current >= 0 ? focus.current : hover.current);

  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    // Navigation and the vector remain available while the optional 3D chunk loads.
    void Promise.all([import("./coin-scene"), document.fonts.ready])
      .then(([{ createCoinScene }]) => {
        if (cancelled || !mount.current) return;
        const instance = createCoinScene(mount.current, () => setReady(false));
        scene.current = instance;
        dispose = instance.dispose;
        instance.select(focus.current >= 0 ? focus.current : hover.current);
        setReady(true);
      })
      .catch(() => {
        /* Keep the fully usable vector fallback on unsupported devices. */
      });
    return () => {
      cancelled = true;
      dispose?.();
      scene.current = null;
    };
  }, []);

  return (
    <nav
      className={`medallion${ready ? " is-rendered" : ""}`}
      aria-label="Explore Kairos"
    >
      <div className="medallion-render" ref={mount} aria-hidden="true" />
      <svg
        className="medallion-fallback"
        viewBox="-32 -42 404 546"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="satin-brass" x1="0" y1="0" x2="1" y2=".6">
            <stop stopColor="#d4b887" />
            <stop offset=".42" stopColor="#ae8c57" />
            <stop offset=".72" stopColor="#c3a675" />
            <stop offset="1" stopColor="#80613d" />
          </linearGradient>
        </defs>
        {coinTiers.map((tier) => (
          <g key={tier.href} transform={`translate(0 ${tier.offsetY})`}>
            <path
              d={tier.d}
              transform="translate(0 8)"
              fill="#36271c"
              stroke="#a18352"
            />
            <path d={tier.d} fill="url(#satin-brass)" stroke="#e3cba1" />
            <path
              d={tier.inner}
              fill="none"
              stroke="#79613e"
              strokeWidth=".7"
            />
            <text
              x="170"
              y={tier.y - 20}
              textAnchor="middle"
              className="medallion-serial"
            >
              {tier.n}
            </text>
            <text
              x="170"
              y={tier.y + 7}
              textAnchor="middle"
              className="medallion-name"
            >
              {tier.name}
            </text>
          </g>
        ))}
      </svg>
      {coinTiers.map((tier, i) => (
        <a
          key={tier.href}
          className={`medallion-link medallion-link-${i}`}
          href={tier.href}
          aria-label={`Explore ${tier.name.toLowerCase()}`}
          onPointerEnter={(event) => {
            if (event.pointerType !== "touch") {
              hover.current = i;
              select();
            }
          }}
          onPointerLeave={() => {
            hover.current = -1;
            select();
          }}
          onFocus={() => {
            focus.current = i;
            select();
          }}
          onBlur={() => {
            focus.current = -1;
            select();
          }}
        >
          <span className="sr-only">{tier.name}</span>
          <span className="medallion-link-hint" aria-hidden="true">
            Explore {tier.name.toLowerCase()} <span>↗</span>
          </span>
        </a>
      ))}
    </nav>
  );
}
