import type { CSSProperties } from "react";

/** Santa hat overlay. Placed over an avatar with CSS; never baked into the photo. */
export function SantaHat({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 46 34"
      className={`pointer-events-none absolute ${className}`}
      style={style}
    >
      <path d="M4 28 C10 8, 26 2, 38 10 L30 26 Z" fill="#C62828" />
      <rect x="1" y="24" width="34" height="9" rx="4.5" fill="#FFFFFF" />
      <circle cx="40" cy="10" r="5" fill="#FFFFFF" />
    </svg>
  );
}
