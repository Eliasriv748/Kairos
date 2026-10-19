import Image from "next/image";
export function Photo({
  src,
  alt,
  className = "",
  priority = false,
  sizes = "(max-width: 760px) 100vw, 50vw",
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <div className={`photo ${className}`}>
      <Image
        src={`/assets/${src}`}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
      />
    </div>
  );
}
export function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="arrow">
      <path
        d={diagonal ? "M5 19 19 5M5 5h14v14" : "M3 12h17m-6-6 6 6-6 6"}
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  );
}
export function MomentMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`moment-mark ${className}`}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth=".6" />
      <circle cx="50" cy="50" r="1.7" fill="currentColor" />
      <path
        d="M50 7v5m43 38h-5M50 93v-5M7 50h5"
        stroke="currentColor"
        strokeWidth=".8"
      />
      <g className="clock-hand">
        <path d="M50 50V20m0 30 17 10" stroke="currentColor" strokeWidth=".8" />
      </g>
    </svg>
  );
}
