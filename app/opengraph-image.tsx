import { ImageResponse } from "next/og";
export const alt = "Kairos — Tea, fragrance, and meaningful moments";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: "#111111",
        color: "#f0ebe3",
        padding: "80px",
        borderTop: "12px solid #c41425",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        <span style={{ fontSize: 24, letterSpacing: 12 }}>KAIROS</span>
        <span style={{ fontSize: 74, lineHeight: 1.05, maxWidth: 700 }}>
          A moment, made meaningful.
        </span>
        <span style={{ fontSize: 22, color: "#c29b79" }}>
          TEA · FRAGRANCE · NEW YORK CITY
        </span>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: 260,
        }}
      >
        {[
          [150, 165, "MATCHA"],
          [205, 110, "FRAGRANCE"],
          [245, 120, "ABOUT"],
        ].map(([w, h, label]) => (
          <div
            key={label}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: Number(w),
              height: Number(h),
              borderRadius: "50%",
              border: "2px solid #cba780",
              background: "#745238",
              color: "#f0ebe3",
              fontSize: 14,
              letterSpacing: 3,
              marginTop: -10,
            }}
          >
            {label}
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
