/* Small custom icons from the designs that lucide-react doesn't have. Same props as lucide. */

type IconProps = { size?: number; strokeWidth?: number; className?: string; "aria-hidden"?: boolean };

/** Gift bag "Badges" tab icon from design/screens/Main.dc.html. */
export function BadgeBagIcon({ size = 24, strokeWidth = 2.2, className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M6 9h12l-1 12H7z" />
      <path d="M12 9V5M9 3l3 2 3-2" />
    </svg>
  );
}

/** Parol lantern from design/screens/Join.dc.html. */
export function Parol({ width = 140, className }: { width?: number; className?: string }) {
  return (
    <svg
      role="img"
      aria-label="Parol lantern"
      width={width}
      height={(width * 170) / 140}
      viewBox="0 0 140 170"
      className={className}
    >
      <line x1="70" y1="0" x2="70" y2="20" stroke="#FFE08A" strokeWidth="3" />
      <polygon
        points="70,20 84,56 122,56 91,78 103,116 70,93 37,116 49,78 18,56 56,56"
        fill="#F4B400"
        stroke="#FFE08A"
        strokeWidth="3"
      />
      <circle cx="70" cy="68" r="14" fill="#C62828" />
      <path d="M52 112 L46 165 M70 100 L70 168 M88 112 L94 165" stroke="#C62828" strokeWidth="4" strokeLinecap="round" />
      <path d="M58 112 L56 150 M82 112 L84 150" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
