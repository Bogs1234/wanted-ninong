"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { BackButton, CreamScreen } from "@/components/ui/Screen";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { friendlyError } from "@/lib/errors";
import type { LinkStatus } from "@/lib/status";
import { createClient } from "@/lib/supabase/client";
import { useMembership } from "./MemberGate";
import { avatarOf, keys, useLinks, useMembers } from "./useFamilyData";

const LOCKED: Record<LinkStatus, { text: string; cls: string }> = {
  requested: { text: "Asked! Waiting for him", cls: "bg-spotted-bg text-spotted-fg" },
  accepted: { text: "On the Wanted list", cls: "bg-caught-bg text-caught-fg" },
  declined: { text: "Not this year", cls: "bg-line text-muted" },
};

/**
 * "Who are your ninongs?" (no design; simple checklist, see docs/tasks.md Phase 2).
 * The inaanak (or the host, for a small kid) asks ninongs -> request_ninong. A ninong is
 * on the watch list only after he accepts (D1). Requests can't be taken back here, so a
 * ninong already asked is shown locked, never as a checkbox that does nothing.
 */
export function NinongPicker({
  kidId,
  kidName,
  backHref,
  onDone,
  onSkip,
}: {
  kidId: string;
  /** Set when the host picks for a kid. */
  kidName?: string;
  backHref?: string;
  onDone: () => void;
  onSkip?: () => void;
}) {
  const { fid, userId } = useMembership();
  const qc = useQueryClient();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [err, setErr] = useState<string | null>(null);
  const forKid = kidId !== userId;

  const ninongs = (members.data ?? []).filter((m) => m.role === "ninong" && m.user_id !== kidId);
  const linkTo = new Map(
    (links.data ?? []).filter((l) => l.inaanak_id === kidId).map((l) => [l.ninong_id, l.status] as const),
  );

  const ask = useMutation({
    mutationFn: async (ids: string[]) => {
      const supabase = createClient();
      for (const ninong of ids) {
        const { error } = await supabase.rpc("request_ninong", forKid ? { fid, ninong, inaanak: kidId } : { fid, ninong });
        if (error) throw error;
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.links(fid) });
      setPicked(new Set());
      onDone();
    },
    onError: (e) => setErr(friendlyError(e)),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.links(fid) }),
  });

  function toggle(id: string) {
    setErr(null);
    setPicked((p) => {
      const next = new Set(p);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const loading = members.isPending || links.isPending;

  return (
    <CreamScreen>
      <div className="flex items-start gap-3 pt-[52px]">
        {backHref && <BackButton href={backHref} />}
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[30px] leading-[1.05] font-extrabold text-red-dark">
            {kidName ? `Who are ${kidName}’s ninongs?` : "Who are your ninongs?"}
          </h1>
          <p className="mt-1.5 text-[15px] leading-snug text-muted">
            {kidName ? `Tap each of ${kidName}’s ninongs.` : "Tap every ninong you’re looking for."} Each ninong says yes
            first, then he goes on the Wanted list.
          </p>
        </div>
      </div>

      {loading && (
        <div className="mt-6">
          <ListSkeleton rows={3} />
        </div>
      )}

      {!loading && ninongs.length === 0 && (
        <div className="mt-6 rounded-[20px] border-2 border-line bg-white px-4 py-5 text-center">
          <div className="font-display text-[20px] font-extrabold">No ninongs here yet</div>
          <p className="mt-1 text-[15px] text-muted">
            When the ninongs join the family, you can pick them here. Ask a grown-up to send them the family code!
          </p>
        </div>
      )}

      {!loading && ninongs.length > 0 && (
        <fieldset className="mt-5 flex flex-col gap-3">
          <legend className="sr-only">Ninongs in this family</legend>
          {ninongs.map((n) => {
            const status = linkTo.get(n.user_id);
            const on = picked.has(n.user_id);
            if (status) {
              const s = LOCKED[status];
              return (
                <div
                  key={n.user_id}
                  className="flex min-h-[72px] items-center gap-3 rounded-[18px] border-2 border-line bg-white px-3 py-2.5"
                >
                  <Avatar {...avatarOf(n)} size={48} />
                  <div className="min-w-0 flex-1 truncate font-display text-[18px] leading-tight font-extrabold">
                    {n.nickname}
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-extrabold ${s.cls}`}>{s.text}</span>
                </div>
              );
            }
            return (
              <label
                key={n.user_id}
                className={`flex min-h-[72px] cursor-pointer items-center gap-3 rounded-[18px] border-2 bg-white px-3 py-2.5 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink ${
                  on ? "border-red" : "border-line"
                }`}
              >
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(n.user_id)} />
                <Avatar {...avatarOf(n)} size={48} />
                <span className="min-w-0 flex-1 truncate font-display text-[18px] leading-tight font-extrabold">
                  {n.nickname}
                </span>
                <span
                  aria-hidden
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] ${
                    on ? "border-red bg-red text-white" : "border-line bg-white"
                  }`}
                >
                  {on && <Check size={20} strokeWidth={3.5} />}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}

      {err && (
        <p className="mt-3 text-[14px] font-bold text-red" role="alert">
          {err}
        </p>
      )}

      <div className="mt-auto flex flex-col pt-6">
        <Button fullWidth disabled={picked.size === 0 || ask.isPending} onClick={() => ask.mutate([...picked])}>
          {picked.size === 0 ? "Tap a ninong first" : picked.size === 1 ? "Ask him!" : `Ask these ${picked.size} ninongs!`}
        </Button>
        {onSkip ? (
          <button type="button" onClick={onSkip} className="mt-2 h-11 text-[15px] font-extrabold text-muted">
            Not now
          </button>
        ) : (
          backHref && (
            <Button href={backHref} variant="outline" color="green" size="md" fullWidth className="mt-3">
              Done
            </Button>
          )
        )}
      </div>
    </CreamScreen>
  );
}
