"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Link } from "@/lib/status";

const key = (fid: string, ninongId: string) => `wn:caught:${fid}:${ninongId}`;

/** Remember that this child already saw the B4 celebration for this ninong (this phone only). */
export function markCelebrated(fid: string, ninongId: string) {
  try {
    localStorage.setItem(key(fid, ninongId), "1");
  } catch {
    /* private mode: they may see it again, that's fine */
  }
}

function celebrated(fid: string, ninongId: string) {
  try {
    return localStorage.getItem(key(fid, ninongId)) === "1";
  } catch {
    return true;
  }
}

/**
 * When a ninong surrenders to me, open the Caught! screen once.
 * Only used on the watch list and the poster, so it never pulls a child out of a half-filled form.
 */
export function useCatchCelebration(fid: string, me: string, links: Link[] | undefined) {
  const router = useRouter();
  const next = (links ?? []).find(
    (l) => l.inaanak_id === me && l.status === "accepted" && l.catch_status === "surrendered" && !celebrated(fid, l.ninong_id),
  )?.ninong_id;
  useEffect(() => {
    if (next) router.push(`/f/${fid}/caught/${next}`);
  }, [next, fid, router]);
}
