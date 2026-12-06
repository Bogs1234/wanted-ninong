"use client";

import type { Buddy } from "@/lib/avatar";
import { createClient } from "@/lib/supabase/client";

/** What the person picked on A3. A new photo is already re-encoded (lib/images.ts). */
export type PictureChoice = {
  kind: "photo" | "buddy";
  buddy: Buddy;
  santaHat: boolean;
  /** New, already re-encoded photo. Null = keep the photo they already have. */
  photo: Blob | null;
};

export const avatarPath = (uid: string) => `${uid}/avatar.jpg`;

/** Signed URL for someone's avatar (short-lived; bucket is private). */
export async function avatarUrl(path: string) {
  const { data } = await createClient().storage.from("avatars").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

/** The current user's own profile, if they made one before (another family). */
export async function loadMyProfile(uid: string) {
  const { data } = await createClient()
    .from("profiles")
    .select("avatar_kind, avatar_path, buddy, santa_hat")
    .eq("id", uid)
    .maybeSingle();
  return data;
}

/**
 * Save the picture choice to the user's profile. Photo is uploaded first; the profile
 * points at it only after the upload worked. Choosing a buddy deletes the old photo.
 */
export async function savePicture(uid: string, choice: PictureChoice) {
  const supabase = createClient();
  const path = avatarPath(uid);

  const { error: upsertErr } = await supabase
    .from("profiles")
    .upsert({ id: uid, buddy: choice.buddy, santa_hat: choice.santaHat }, { onConflict: "id" });
  if (upsertErr) throw upsertErr;

  if (choice.kind === "photo") {
    if (choice.photo) {
      const { error } = await supabase.storage
        .from("avatars")
        .upload(path, choice.photo, { upsert: true, contentType: "image/jpeg", cacheControl: "0" });
      if (error) throw error;
    }
    const { error } = await supabase.from("profiles").update({ avatar_kind: "photo", avatar_path: path }).eq("id", uid);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("profiles").update({ avatar_kind: "buddy", avatar_path: null }).eq("id", uid);
    if (error) throw error;
    await supabase.storage.from("avatars").remove([path]); // fine if there was none
  }
}
