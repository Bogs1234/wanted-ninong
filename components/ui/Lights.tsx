import { useId } from "react";

type Props = {
  /**
   * "green": on a green header (dark wire, white bulbs). "cream": on the cream page (green wire, green bulbs).
   * "gold": on the ninong's gold header (brown wire; red, white and green bulbs).
   */
  on?: "green" | "cream" | "gold";
  className?: string;
};

/**
 * Christmas lights strip for the top of every screen.
 * The 390px design repeats as a pattern, so it tiles cleanly on wider screens.
 */
export function Lights({ on = "cream", className = "" }: Props) {
  const id = useId();
  const wire = on === "green" ? "#0E3F26" : on === "gold" ? "#7A4900" : "#17603A";
  const second = on === "gold" ? "#FFFFFF" : "#F4B400";
  const third = on === "green" ? "#FFFFFF" : on === "gold" ? "#2E8A55" : "#17603A";
  const colors = ["#C62828", second, third];
  // The column is at most 480px wide: 8 bulbs every 65px cover it. Bulbs are real shapes
  // (not inside the pattern) so their twinkle animates on every browser, iOS Safari too.
  const bulbs = Array.from({ length: 8 }, (_, i) => ({ cx: 32 + i * 65, fill: colors[i % 3] }));

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 left-0 h-[34px] w-full ${className}`}
    >
      <defs>
        <pattern id={id} width="390" height="34" patternUnits="userSpaceOnUse">
          <path
            d="M0 4 Q32 22 65 4 T130 4 T195 4 T260 4 T325 4 T390 4"
            stroke={wire}
            strokeWidth="2.5"
            fill="none"
          />
        </pattern>
      </defs>
      <rect width="100%" height="34" fill={`url(#${id})`} />
      {bulbs.map((b) => (
        <ellipse key={b.cx} className="lights-bulb" cx={b.cx} cy="20" rx="5" ry="7" fill={b.fill} />
      ))}
    </svg>
  );
}
