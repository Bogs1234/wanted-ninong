import type { Buddy } from "@/lib/avatar";

export const BUDDY_LABELS: Record<Buddy, string> = {
  star: "Star",
  tree: "Christmas tree",
  gift: "Gift",
  bell: "Bell",
  snowman: "Snowman",
};

/** Christmas buddy pictures, copied from design/screens/Profile.dc.html (snowman drawn to match). */
export function BuddyIcon({ buddy, size = 28, className }: { buddy: Buddy; size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40" className={className}>
      {buddy === "star" && (
        <polygon
          points="20,3 24.5,14 36,14 27,21.5 30.5,34 20,26.5 9.5,34 13,21.5 4,14 15.5,14"
          fill="#F4B400"
        />
      )}
      {buddy === "tree" && (
        <>
          <polygon points="20,3 33,20 27,20 36,32 4,32 13,20 7,20" fill="#17603A" />
          <rect x="17" y="32" width="6" height="6" fill="#8E5A2B" />
        </>
      )}
      {buddy === "gift" && (
        <>
          <rect x="6" y="15" width="28" height="21" rx="3" fill="#C62828" />
          <rect x="17" y="15" width="6" height="21" fill="#F4B400" />
          <rect x="4" y="11" width="32" height="7" rx="2" fill="#8E1B1B" />
        </>
      )}
      {buddy === "bell" && (
        <>
          <path d="M20 6 C11 6, 10 16, 10 22 L6 30 L34 30 L30 22 C30 16, 29 6, 20 6 Z" fill="#F4B400" />
          <circle cx="20" cy="33" r="4" fill="#B26A00" />
        </>
      )}
      {buddy === "snowman" && (
        <>
          <circle cx="20" cy="27" r="10" fill="#FFFFFF" stroke="#6B5A52" strokeWidth="2" />
          <circle cx="20" cy="12" r="7" fill="#FFFFFF" stroke="#6B5A52" strokeWidth="2" />
          <rect x="11" y="17.5" width="18" height="4" rx="2" fill="#C62828" />
          <circle cx="17.5" cy="11" r="1.3" fill="#2B1B17" />
          <circle cx="22.5" cy="11" r="1.3" fill="#2B1B17" />
          <path d="M20 13 L24 14 L20 15 Z" fill="#B26A00" />
          <circle cx="20" cy="26" r="1.4" fill="#2B1B17" />
          <circle cx="20" cy="31" r="1.4" fill="#2B1B17" />
        </>
      )}
    </svg>
  );
}
