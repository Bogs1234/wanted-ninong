"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { Buddy } from "@/lib/avatar";
import type { Role } from "@/lib/roles";
import type { Link } from "@/lib/status";
import { createClient } from "@/lib/supabase/client";

/** One approved member of this family, with their picture ready for <Avatar>. */
export type Member = {
  user_id: string;
  nickname: string;
  /** Main role (first of roles). Picks the home screen; see lib/roles.ts. */
  role: Role;
  /** Every role they play here, for example Ninong + Relative. */
  roles: Role[];
  is_host: boolean;
  /** They set a profile photo (it may still be hidden in this family). */
  hasPhoto: boolean;
  /** The host hid their photo in this family. */
  pictureHidden: boolean;
  photoUrl: string | null;
  buddy: Buddy | null;
  santaHat: boolean;
};

export type Sighting = {
  id: string;
  ninong_id: string;
  spotter_id: string;
  place_name: string;
  note: string | null;
  photo_path: string | null;
  created_at: string;
};

/** Props for <Avatar> from a member (photo, else buddy, else initials). */
export const avatarOf = (m: Member) => ({ name: m.nickname, photoUrl: m.photoUrl, buddy: m.buddy, santaHat: m.santaHat });

export const keys = {
  members: (fid: string) => ["family-members", fid] as const,
  links: (fid: string) => ["family-links", fid] as const,
  sightings: (fid: string) => ["family-sightings", fid] as const,
  reactions: (fid: string) => ["family-reactions", fid] as const,
  photos: (fid: string) => ["family-photos", fid] as const,
  reports: (fid: string) => ["family-reports", fid] as const,
};

/** Approved members (RLS: only for approved members of this family). Photos via short-lived signed URLs. */
export function useMembers(fid: string) {
  return useQuery({
    queryKey: keys.members(fid),
    // Signed URLs last an hour; don't swap image URLs on every focus.
    staleTime: 10 * 60_000,
    queryFn: async (): Promise<Member[]> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("memberships")
        .select("user_id, nickname, role, roles, is_host, picture_hidden, profiles(avatar_kind, avatar_path, buddy, santa_hat)")
        .eq("family_id", fid)
        .eq("status", "approved")
        .order("created_at");
      if (error) throw error;

      // The host can hide someone's picture in this family only: then they show their buddy.
      const showsPhoto = (m: (typeof data)[number]) => !m.picture_hidden && m.profiles?.avatar_kind === "photo";
      const paths = data
        .map((m) => (showsPhoto(m) ? m.profiles!.avatar_path : null))
        .filter((p): p is string => !!p);
      const urls = new Map<string, string>();
      if (paths.length) {
        const { data: signed } = await supabase.storage.from("avatars").createSignedUrls(paths, 3600);
        for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
      }

      return data.map((m) => {
        const p = m.profiles;
        const photoUrl = showsPhoto(m) && p?.avatar_path ? (urls.get(p.avatar_path) ?? null) : null;
        return {
          user_id: m.user_id,
          nickname: m.nickname,
          role: m.role,
          roles: m.roles,
          is_host: m.is_host,
          hasPhoto: p?.avatar_kind === "photo",
          pictureHidden: m.picture_hidden,
          photoUrl,
          buddy: photoUrl ? null : ((p?.buddy as Buddy | undefined) ?? null),
          santaHat: p?.santa_hat ?? false,
        };
      });
    },
  });
}

/** Every ninong-inaanak link in this family (requested, accepted, declined). */
export function useLinks(fid: string) {
  return useQuery({
    queryKey: keys.links(fid),
    queryFn: async (): Promise<Link[]> => {
      const { data, error } = await createClient()
        .from("godchild_links")
        .select("ninong_id, inaanak_id, status, catch_status, huli_sighting, huli_sent_at")
        .eq("family_id", fid);
      if (error) throw error;
      return data;
    },
  });
}

/** Recent visible sightings in this family, newest first. Hidden ones never count (even for the host). */
export function useSightings(fid: string) {
  return useQuery({
    queryKey: keys.sightings(fid),
    queryFn: async (): Promise<Sighting[]> => {
      const { data, error } = await createClient()
        .from("sightings")
        .select("id, ninong_id, spotter_id, place_name, note, photo_path, created_at")
        .eq("family_id", fid)
        .eq("hidden", false)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });
}

/** Sighting photo links last 30 minutes; re-sign when less than 10 are left. */
const PHOTO_TTL_S = 30 * 60;
const PHOTO_RENEW_MS = 10 * 60_000;
const photoCache = new Map<string, { url: string; exp: number }>();

/**
 * Short-lived signed URLs for sighting photos (private bucket). Only paths that are new or
 * about to expire are signed, so a live insert doesn't reload every picture in the feed.
 * Storage RLS only signs photos of sightings the viewer can see.
 */
export function useSightingPhotos(fid: string, paths: (string | null | undefined)[]) {
  const wanted = [...new Set(paths.filter((p): p is string => !!p))].sort();
  return useQuery({
    queryKey: [...keys.photos(fid), wanted.join("|")],
    enabled: wanted.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000,
    queryFn: async (): Promise<Map<string, string>> => {
      const soon = Date.now() + PHOTO_RENEW_MS;
      const missing = wanted.filter((p) => (photoCache.get(p)?.exp ?? 0) < soon);
      if (missing.length) {
        const { data } = await createClient().storage.from("sightings").createSignedUrls(missing, PHOTO_TTL_S);
        const exp = Date.now() + PHOTO_TTL_S * 1000;
        for (const s of data ?? []) if (s.path && s.signedUrl) photoCache.set(s.path, { url: s.signedUrl, exp });
      }
      const out = new Map<string, string>();
      for (const p of wanted) {
        const hit = photoCache.get(p);
        if (hit) out.set(p, hit.url);
      }
      return out;
    },
  });
}

export type ReactionRow = { sighting_id: string; user_id: string; kind: string };

export const reactionsKey = (fid: string, sightingIds: string[]) =>
  [...keys.reactions(fid), [...sightingIds].sort().join("|")] as const;

/** Reactions on the given sightings (RLS: only on sightings I can see). */
export function useReactions(fid: string, sightingIds: string[]) {
  const ids = [...sightingIds].sort();
  return useQuery({
    queryKey: reactionsKey(fid, ids),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    queryFn: async (): Promise<ReactionRow[]> => {
      const { data, error } = await createClient()
        .from("reactions")
        .select("sighting_id, user_id, kind")
        .in("sighting_id", ids);
      if (error) throw error;
      return data;
    },
  });
}

/** Latest visible sighting per ninong. */
export function latestByNinong(sightings: Sighting[] | undefined) {
  const map = new Map<string, Sighting>();
  for (const s of sightings ?? []) if (!map.has(s.ninong_id)) map.set(s.ninong_id, s);
  return map;
}

/**
 * Live updates for one family: links (requests, accepts, catches), sightings and members.
 * Mounted once by MemberGate. Realtime respects RLS, so only this family's rows arrive.
 */
export function useFamilyLive(fid: string) {
  const qc = useQueryClient();
  useEffect(() => {
    const supabase = createClient();
    const on = (table: string, ...ks: (readonly string[])[]) => ({
      table,
      run: () => ks.forEach((queryKey) => qc.invalidateQueries({ queryKey })),
    });
    const subs = [
      // Links also change when a post is hidden (its Huli ka is undone). Members never get the
      // sighting UPDATE for a row they can no longer see, so refresh sightings here too.
      on("godchild_links", keys.links(fid), keys.sightings(fid)),
      // New, hidden or photo-attached sightings: refresh the feed, its reactions and the host's reports.
      on("sightings", keys.sightings(fid), keys.reactions(fid), keys.reports(fid)),
      on("memberships", keys.members(fid)),
    ];
    let channel = supabase.channel(`family:${fid}`);
    for (const s of subs)
      channel = channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table: s.table, filter: `family_id=eq.${fid}` },
        s.run,
      );
    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fid, qc]);
}
