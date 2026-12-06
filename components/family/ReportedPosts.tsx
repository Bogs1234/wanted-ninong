"use client";

/* eslint-disable @next/next/no-img-element -- short-lived signed URLs */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { timeAgo } from "@/lib/dates";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import { useMembership } from "./MemberGate";
import { keys, useMembers, useSightingPhotos } from "./useFamilyData";
import { useNow } from "./useNow";

type Reported = {
  sid: string;
  ninong_id: string;
  spotter_id: string;
  place_name: string;
  note: string | null;
  photo_path: string | null;
  created_at: string;
  reasons: string[];
};

/** Reports on posts in this family. Host only (RLS: reports_select is host-only). */
export function useReports(fid: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.reports(fid),
    enabled,
    queryFn: async (): Promise<Reported[]> => {
      const { data, error } = await createClient()
        .from("reports")
        .select("reason, created_at, sightings!inner(id, family_id, ninong_id, spotter_id, place_name, note, photo_path, hidden, created_at)")
        .eq("sightings.family_id", fid)
        .eq("sightings.hidden", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const bySid = new Map<string, Reported>();
      for (const r of data) {
        const s = r.sightings;
        const row = bySid.get(s.id) ?? {
          sid: s.id,
          ninong_id: s.ninong_id,
          spotter_id: s.spotter_id,
          place_name: s.place_name,
          note: s.note,
          photo_path: s.photo_path,
          created_at: s.created_at,
          reasons: [],
        };
        if (r.reason) row.reasons.push(r.reason);
        bySid.set(s.id, row);
      }
      return [...bySid.values()];
    },
  });
}

/** A4 section: "Reported posts". The host hides a post or keeps it. */
export function ReportedPosts() {
  const { fid } = useMembership();
  const qc = useQueryClient();
  const reports = useReports(fid, true);
  const members = useMembers(fid);
  const now = useNow();
  const photos = useSightingPhotos(
    fid,
    (reports.data ?? []).map((r) => r.photo_path),
  );
  const [err, setErr] = useState<string | null>(null);

  const act = useMutation({
    mutationFn: async ({ sid, hide }: { sid: string; hide: boolean }) => {
      const supabase = createClient();
      const { error } = hide
        ? await supabase.rpc("hide_sighting", { sid })
        : await supabase.rpc("dismiss_reports", { sid });
      if (error) throw error;
    },
    onSuccess: () => {
      setErr(null);
      qc.invalidateQueries({ queryKey: keys.reports(fid) });
      qc.invalidateQueries({ queryKey: keys.sightings(fid) });
    },
    onError: (e) => setErr(friendlyError(e)),
  });

  const list = reports.data ?? [];
  if (list.length === 0) return null;
  const name = (id: string) => members.data?.find((m) => m.user_id === id)?.nickname ?? "Someone";

  return (
    <section id="reports" aria-labelledby="reports-title" className="flex flex-col gap-3">
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <h2 id="reports-title" className="font-display text-[20px] font-extrabold text-red-dark">
          Reported posts
        </h2>
        <div className="text-[13px] font-bold text-muted">Only you see this</div>
      </div>
      {err && (
        <p role="alert" className="text-[14px] font-bold text-red">
          {err}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {list.map((r) => {
          const url = r.photo_path ? photos.data?.get(r.photo_path) : null;
          const counts = new Map<string, number>();
          for (const x of r.reasons) counts.set(x, (counts.get(x) ?? 0) + 1);
          return (
            <li key={r.sid} className="rounded-[18px] border-2 border-line bg-white p-3">
              <div className="flex gap-3">
                <div className="h-16 w-16 flex-none overflow-hidden rounded-[14px] bg-mint">
                  {url && <img src={url} alt={`Reported photo of ${name(r.ninong_id)}`} className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-extrabold">
                    {name(r.spotter_id)} spotted <span className="text-red">{name(r.ninong_id)}</span>
                  </div>
                  <div className="text-[12px] font-bold text-muted">
                    {r.place_name} · {timeAgo(r.created_at, now)}
                  </div>
                  {r.note && <p className="mt-1 text-[14px] break-words">{r.note}</p>}
                </div>
              </div>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {[...counts].map(([reason, n]) => (
                  <li key={reason} className="rounded-full bg-wanted-bg px-2.5 py-1 text-[12px] font-extrabold text-wanted-fg">
                    {reason}
                    {n > 1 ? ` · ${n}` : ""}
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex gap-2.5">
                <button
                  type="button"
                  disabled={act.isPending}
                  onClick={() => act.mutate({ sid: r.sid, hide: false })}
                  className="h-11 flex-1 rounded-full border-2 border-line bg-white text-[15px] font-extrabold text-green"
                >
                  It’s OK, keep it
                </button>
                <button
                  type="button"
                  disabled={act.isPending}
                  onClick={() => act.mutate({ sid: r.sid, hide: true })}
                  className="h-11 flex-1 rounded-full bg-red text-[15px] font-extrabold text-white active:translate-y-px"
                >
                  Hide post
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
