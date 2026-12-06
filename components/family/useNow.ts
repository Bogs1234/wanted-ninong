"use client";

import { useEffect, useState } from "react";

/** Current time, refreshed every minute (for "15 min ago" and the 24-hour Spotted window). */
export function useNow(everyMs = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(t);
  }, [everyMs]);
  return now;
}
