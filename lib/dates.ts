/** Dates in Philippine time. Everyone plays on Manila time, whatever the phone says. */

const MANILA = "Asia/Manila";

/** Today's calendar date in Manila as [year, month 1-12, day]. */
export function manilaDate(now: Date): [number, number, number] {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: MANILA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return [get("year"), get("month"), get("day")];
}

const dayNumber = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m - 1, d) / 86_400_000);

export type Countdown = { label: string; value: string };

/**
 * Header tile on the inaanak home.
 * Before Christmas: "CHRISTMAS IN 19 days". On Dec 25: "IT'S CHRISTMAS! Today".
 * Dec 26 to Jan 6 (the season ends on Three Kings): "GAME ENDS IN N days".
 */
export function christmasCountdown(now: Date): Countdown {
  const [y, m, d] = manilaDate(now);
  const today = dayNumber(y, m, d);
  const plural = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

  if (m === 12 && d === 25) return { label: "IT’S CHRISTMAS!", value: "Today" };
  if (m === 12 && d > 25) return { label: "GAME ENDS IN", value: plural(dayNumber(y + 1, 1, 6) - today) };
  if (m === 1 && d <= 6) {
    const left = dayNumber(y, 1, 6) - today;
    return left === 0 ? { label: "GAME ENDS", value: "Today" } : { label: "GAME ENDS IN", value: plural(left) };
  }
  return { label: "CHRISTMAS IN", value: plural(dayNumber(y, 12, 25) - today) };
}

/** "just now", "15 min ago", "3 hours ago", "2 days ago". */
export function timeAgo(iso: string, now: Date): string {
  const s = Math.max(0, (now.getTime() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  const min = Math.floor(s / 60);
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} ${h === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(h / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}
