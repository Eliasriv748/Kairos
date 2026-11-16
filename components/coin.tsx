"use client";

import { useEffect, useRef, useState } from "react";
import { brassStops, coinTiers, engraving, tierFinishes } from "./coin-shape";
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
        {coinTiers.map((tier, index) => {
          const {
            gradient: [x1, y1, x2, y2],
            dings,
            scratches,
          } = tierFinishes[index];
          const gradientId = `satin-brass-${tier.n}`;
          const clipId = `brass-rim-${tier.n}`;
          return (
            <g key={tier.href} transform={`translate(0 ${tier.offsetY})`}>
              <defs>
                <linearGradient
                  id={gradientId}
                  gradientUnits="userSpaceOnUse"
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                >
                  {brassStops.map(([offset, color]) => (
                    <stop key={offset} offset={offset} stopColor={color} />
                  ))}
                </linearGradient>
                <clipPath id={clipId}>
                  <path d={tier.d} />
                </clipPath>
              </defs>
              <path
                d={tier.d}
                transform="translate(0 8)"
                fill="#36271c"
                stroke="#a18352"
              />
              <path d={tier.d} fill={`url(#${gradientId})`} stroke="#d2b581" />
              <g clipPath={`url(#${clipId})`}>
                {dings.map(([x, y]) => (
                  <ellipse
                    key={x}
                    cx={x}
                    cy={y}
                    rx="3.6"
                    ry="1.7"
                    fill="#574027"
                    opacity=".28"
                    transform={`rotate(-32 ${x} ${y})`}
                  />
                ))}
                {scratches.map(([x, y, dx, dy]) => (
                  <path
                    key={x}
                    d={`M${x} ${y}l${dx} ${dy}`}
                    stroke="#614726"
                    strokeWidth=".65"
                    opacity=".36"
                    strokeLinecap="round"
                  />
                ))}
              </g>
              <path
                d={tier.inner}
                fill="none"
                stroke={engraving.line}
                strokeWidth=".7"
              />
              <text
                x="170"
                y={tier.y - 20}
                dominantBaseline="middle"
                textAnchor="middle"
                className="medallion-serial"
              >
                {tier.n}
              </text>
              <text
                x="170"
                y={tier.y + 5}
                dominantBaseline="middle"
                textAnchor="middle"
                className="medallion-name"
              >
                {tier.name}
              </text>
              <path
                d={`M150 ${tier.y + 24}h40`}
                stroke={engraving.line}
                strokeWidth=".7"
              />
            </g>
          );
        })}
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
