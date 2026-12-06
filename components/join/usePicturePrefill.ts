"use client";

import { useQuery } from "@tanstack/react-query";
import type { Buddy } from "@/lib/avatar";
import { avatarUrl, loadMyProfile, type PictureChoice } from "@/lib/picture";

export const DEFAULT_PICTURE: PictureChoice = { kind: "buddy", buddy: "star", santaHat: true, photo: null };

/**
 * If this person already has a picture (from another family), start A3 from it so joining
 * a second family doesn't wipe their only photo. One picture per person (spec §4).
 */
export function usePicturePrefill(uid: string | null) {
  return useQuery({
    queryKey: ["my-profile", uid],
    enabled: !!uid,
    queryFn: async () => {
      const p = await loadMyProfile(uid!);
      if (!p) return { choice: DEFAULT_PICTURE, photoUrl: null as string | null };
      const photoUrl = p.avatar_kind === "photo" && p.avatar_path ? await avatarUrl(p.avatar_path) : null;
      const choice: PictureChoice = {
        kind: photoUrl ? "photo" : "buddy",
        buddy: p.buddy as Buddy,
        santaHat: p.santa_hat,
        photo: null,
      };
      return { choice, photoUrl };
    },
  });
}
