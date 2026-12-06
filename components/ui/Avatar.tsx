/* eslint-disable @next/next/no-img-element -- photos come from short-lived signed URLs */
import type { Buddy } from "@/lib/avatar";
import { colorFor, initialOf } from "@/lib/avatar";
import { BuddyIcon } from "./BuddyIcon";
import { SantaHat } from "./SantaHat";

type Props = {
  /** Nickname in this family. Used for initials, colour and the alt text. */
  name: string;
  /** Signed URL of the profile photo, if the person has one. */
  photoUrl?: string | null;
  /** Christmas buddy, used when there is no photo. */
  buddy?: Buddy | null;
  santaHat?: boolean;
  /** Diameter in px. */
  size?: number;
  /** "ring": white border + line ring, as on cards. "plain": no border. */
  frame?: "ring" | "plain";
  className?: string;
};

/** Shows the photo if set, else the Christmas buddy, else initials. Santa hat is an overlay. */
export function Avatar({
  name,
  photoUrl,
  buddy,
  santaHat = false,
  size = 48,
  frame = "ring",
  className = "",
}: Props) {
  const color = colorFor(name);
  const border = frame === "ring" ? Math.max(2, Math.round(size * 0.045)) : 0;
  const ring = frame === "ring" ? `0 0 0 2px var(--color-line)` : undefined;

  let inner: React.ReactNode;
  let bg: string = color.bg;
  if (photoUrl) {
    inner = <img src={photoUrl} alt="" className="h-full w-full object-cover" draggable={false} />;
    bg = "var(--color-line)";
  } else if (buddy) {
    inner = <BuddyIcon buddy={buddy} size={Math.round(size * 0.58)} />;
    bg = "var(--color-wanted-bg)";
  } else {
    inner = (
      <span
        className="font-display leading-none font-extrabold"
        style={{ fontSize: Math.round(size * 0.41), color: color.fg }}
      >
        {initialOf(name)}
      </span>
    );
  }

  // Hat size and position follow the Wanted card (68px avatar, 46x34 hat at -18/30, rotated 18deg).
  const hatW = Math.round(size * 0.68);

  return (
    <span
      role="img"
      aria-label={name}
      className={`relative inline-flex shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <span
        className="flex h-full w-full items-center justify-center overflow-hidden rounded-full"
        style={{ background: bg, border: border ? `${border}px solid #FFFFFF` : undefined, boxShadow: ring }}
      >
        {inner}
      </span>
      {santaHat && (
        <SantaHat
          style={{
            width: hatW,
            height: Math.round((hatW * 34) / 46),
            top: -Math.round(size * 0.265),
            left: Math.round(size * 0.44),
            transform: "rotate(18deg)",
          }}
        />
      )}
    </span>
  );
}
