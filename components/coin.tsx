export function Coin() {
  return (
    <div className="coin-stage">
      <svg
        className="coin"
        viewBox="0 0 340 460"
        role="group"
        aria-label="The Kairos coin: explore matcha, fragrance, and our story"
      >
        <defs>
          <linearGradient id="bronze" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#503a2a" />
            <stop offset=".28" stopColor="#b68b64" />
            <stop offset=".47" stopColor="#68482f" />
            <stop offset=".73" stopColor="#916747" />
            <stop offset="1" stopColor="#3c2a21" />
          </linearGradient>
          <filter id="relief">
            <feDropShadow dx="0" dy="9" stdDeviation="5" floodOpacity=".65" />
          </filter>
        </defs>
        {[
          {
            href: "/matcha",
            name: "MATCHA",
            n: "01",
            d: "M170 24C227 24 267 75 267 126C267 171 229 199 170 199S73 171 73 126C73 75 113 24 170 24Z",
            y: 123,
            inner:
              "M170 38C219 38 253 82 253 126C253 162 221 185 170 185S87 162 87 126C87 82 121 38 170 38Z",
          },
          {
            href: "/fragrance",
            name: "FRAGRANCE",
            n: "02",
            d: "M67 174C98 160 126 173 170 173S242 160 273 174C301 188 313 220 307 248C301 288 244 304 170 304S39 288 33 248C27 220 39 188 67 174Z",
            y: 241,
            inner:
              "M72 187C103 176 131 187 170 187S237 176 268 187C289 199 298 223 293 245C287 275 239 290 170 290S53 275 47 245C42 223 51 199 72 187Z",
          },
          {
            href: "/about",
            name: "ABOUT",
            n: "03",
            d: "M62 284C93 273 121 285 170 285S247 273 278 284C314 301 330 342 313 378C294 418 243 438 170 438S46 418 27 378C10 342 26 301 62 284Z",
            y: 360,
            inner:
              "M67 298C98 289 126 299 170 299S242 289 273 298C300 313 314 345 300 372C284 405 237 424 170 424S56 405 40 372C26 345 40 313 67 298Z",
          },
        ].map((t) => (
          <a
            key={t.href}
            href={t.href}
            aria-label={`Explore ${t.name.toLowerCase()}`}
            className="coin-tier"
          >
            <title>{`${t.name} — enter this ritual`}</title>
            <g className="coin-chamber">
              <path
                d={t.d}
                transform="translate(0 7)"
                fill="#493022"
                stroke="#6e4b34"
                strokeWidth="2"
              />
              <path
                className="chamber-rim"
                d={t.d}
                fill="#271b15"
                stroke="#b18a65"
                strokeWidth="1"
              />
              <path
                d={t.inner}
                fill="#110d0b"
                stroke="#6e4b34"
                strokeWidth="2"
              />
            </g>
            <g className="coin-lid" pointerEvents="none">
              <path
                d={t.d}
                transform="translate(0 4)"
                fill="#61422d"
                stroke="#38261b"
                strokeWidth="1"
              />
              <path
                d={t.d}
                fill="url(#bronze)"
                stroke="#b99473"
                strokeWidth="1"
                filter="url(#relief)"
              />
              <path d={t.inner} fill="none" stroke="#2b1f18" strokeWidth="2" />
              <path
                d={t.inner}
                fill="none"
                stroke="#d2ab84"
                strokeWidth=".7"
                transform="translate(0 1.5)"
              />
              <text
                className="coin-number"
                x="170"
                y={t.y - 23}
                textAnchor="middle"
              >
                {t.n}
              </text>
              <text
                className="coin-label"
                x="170"
                y={t.y + 3}
                textAnchor="middle"
              >
                {t.name}
              </text>
              <path
                d={`M${t.name === "MATCHA" ? 135 : 120} ${t.y + 20}H${t.name === "MATCHA" ? 205 : 220}`}
                stroke="#3b281c"
              />
              <circle cx="170" cy={t.y + 33} r="2" fill="#3b281c" />
            </g>
          </a>
        ))}
      </svg>
    </div>
  );
}
