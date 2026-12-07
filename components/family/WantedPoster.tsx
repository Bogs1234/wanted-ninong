"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, ChevronLeft, Eye, Share2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { StatusPill } from "@/components/ui/StatusPill";
import { timeAgo } from "@/lib/dates";
import { friendlyError } from "@/lib/errors";
import { caughtCount, isRecent, posterStatus } from "@/lib/status";
import { createClient } from "@/lib/supabase/client";
import { useMembership } from "./MemberGate";
import { useCatchCelebration } from "./useCatchCelebration";
import { avatarOf, keys, useLinks, useMembers, useSightings } from "./useFamilyData";
import { useNow } from "./useNow";

function Star({ className }: { className: string }) {
  return (
    <svg aria-hidden width="34" height="34" viewBox="0 0 40 40" className={`absolute ${className}`}>
      <polygon points="20,2 24.5,14 37,14 27,22 31,35 20,27 9,35 13,22 3,14 15.5,14" fill="#F4B400" />
    </svg>
  );
}

/** B2 Wanted poster (design/screens/Wanted.dc.html). */
export function WantedPoster() {
  const { ninongId } = useParams<{ ninongId: string }>();
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const sightings = useSightings(fid);
  const now = useNow();
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [huliBusy, setHuliBusy] = useState(false);
  const qc = useQueryClient();
  useCatchCelebration(fid, userId, me.role === "inaanak" ? links.data : undefined);

  if (members.isPending || links.isPending) return <LoadingScreen />;

  const byId = new Map((members.data ?? []).map((m) => [m.user_id, m]));
  const ninong = byId.get(ninongId);
  const hisLinks = (links.data ?? []).filter((l) => l.ninong_id === ninongId && byId.has(l.inaanak_id));
  const accepted = hisLinks.filter((l) => l.status === "accepted");

  // Rule 4: no poster until he has accepted the challenge.
  if (!ninong || ninong.role !== "ninong" || accepted.length === 0)
    return (
      <MessageScreen
        title="No poster yet"
        body="This ninong isn’t in the game yet. His poster goes up once he accepts the challenge!"
        action={
          <Button fullWidth color="gold" href={`/f/${fid}`}>
            Back home
          </Button>
        }
      />
    );

  const seen = (sightings.data ?? []).filter((s) => s.ninong_id === ninongId);
  const last = seen[0] ?? null;
  const status = posterStatus(hisLinks, last?.created_at ?? null, now);
  const { caught, total } = caughtCount(hisLinks);
  const myLink = accepted.find((l) => l.inaanak_id === userId);
  const pill =
    status === "spotted" && last ? `Spotted ${timeAgo(last.created_at, now)}` : status === "caught" ? "Caught!" : "Wanted";

  // "Huli ka, Ninong!" (send_huli): only with a visible sighting in the last 24 hours and while
  // this child is still looking. The server checks again.
  const canHuli = !!myLink && myLink.catch_status === "looking" && isRecent(last?.created_at, now);
  const hint = !myLink
    ? null
    : myLink.catch_status === "surrendered"
      ? "You caught him already!"
      : myLink.catch_status === "huli_sent"
        ? "You found him! Waiting for Ninong to surrender."
        : !isRecent(last?.created_at, now)
          ? "Someone needs to spot him first!"
          : `${ninong.nickname} was spotted! Tap to tell him “Huli ka!”`;

  async function sendHuli() {
    setHuliBusy(true);
    const { error } = await createClient().rpc("send_huli", { fid, ninong: ninongId });
    setHuliBusy(false);
    if (error) {
      flash(friendlyError(error));
      return;
    }
    flash(`Huli ka! ${ninong!.nickname} will get your message.`);
    qc.invalidateQueries({ queryKey: keys.links(fid) });
  }

  function flash(msg: string) {
    setShareMsg(msg);
    setTimeout(() => setShareMsg(null), 2800);
  }

  async function share() {
    const url = window.location.href;
    const text = `Help me find ${ninong!.nickname}! Snap him if you see him.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Wanted: Ninong", text, url });
        return;
      }
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setShareMsg("Link copied! Only family can open it.");
    } catch {
      setShareMsg("Couldn’t share right now.");
    }
    setTimeout(() => setShareMsg(null), 2500);
  }

  const circleBtn = "flex h-11 w-11 items-center justify-center rounded-full bg-white/16 text-white";

  return (
    <main className="flex min-h-dvh flex-1 flex-col bg-green">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <Link href={`/f/${fid}`} aria-label="Back to Watch List" className={circleBtn}>
          <ChevronLeft size={22} strokeWidth={2.4} aria-hidden />
        </Link>
        <div className="font-display text-[18px] font-bold text-white">Wanted Poster</div>
        <button type="button" aria-label="Share poster" onClick={share} className={circleBtn}>
          <Share2 size={20} strokeWidth={2.2} aria-hidden />
        </button>
      </div>

      <section
        aria-label={`Wanted poster for ${ninong.nickname}`}
        className="relative mx-5 mt-1.5 flex flex-col items-center rounded-[22px] border-4 border-dashed border-red bg-paper px-[18px] pt-4 pb-[18px]"
      >
        <Star className="-top-3.5 -left-2.5" />
        <Star className="-top-3.5 -right-2.5" />
        <h1 className="animate-stamp font-display text-[46px] leading-none font-extrabold tracking-[0.12em] text-red">WANTED</h1>
        <div className="text-[13px] font-extrabold tracking-[0.06em] text-red-dark">FOR UNPAID AGUINALDO</div>
        <Avatar {...avatarOf(ninong)} size={120} className="mt-[18px]" />
        <div className="mt-2.5 text-center font-display text-[30px] leading-none font-extrabold">{ninong.nickname}</div>
        <StatusPill status={status} className="mt-2 px-3 py-1 text-[13px]">
          {pill}
        </StatusPill>

        <div className="mt-3.5 w-full rounded-[14px] bg-white px-3 py-2.5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[11px] font-extrabold tracking-[0.05em] text-muted">WHO HAS CAUGHT HIM?</h2>
            <div className="text-[12px] font-extrabold text-green">
              {caught} of {total}
            </div>
          </div>
          <ul className="mt-2 grid grid-cols-3 gap-1.5">
            {accepted.map((l) => {
              const kid = byId.get(l.inaanak_id)!;
              const done = l.catch_status === "surrendered";
              return (
                <li
                  key={kid.user_id}
                  className={`flex min-w-0 items-center gap-[5px] rounded-full py-1 pr-2 pl-1 text-[13px] font-extrabold ${
                    done ? "bg-caught-bg text-caught-fg" : "bg-wanted-bg text-wanted-fg"
                  }`}
                >
                  {done ? (
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-green text-white">
                      <Check size={14} strokeWidth={3.5} aria-hidden />
                    </span>
                  ) : (
                    <Avatar {...avatarOf(kid)} santaHat={false} size={24} frame="plain" className="bg-white rounded-full" />
                  )}
                  <span className="truncate">{kid.nickname}</span>
                  {done && <span className="sr-only">(caught him)</span>}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[13px] font-bold text-muted">
            Reward: one aguinaldo for <b className="text-ink">each</b> inaanak who catches him!
          </p>
        </div>
      </section>

      <div className="mt-[18px] flex flex-1 flex-col gap-2.5 rounded-t-[28px] bg-cream px-5 pt-[18px] pb-5">
        <div className="flex gap-2.5">
          {myLink && (
            <Button
              size="md"
              disabled={!canHuli || huliBusy}
              onClick={sendHuli}
              aria-describedby="huli-hint"
              className="h-14! flex-[1.4] gap-2 px-2! text-[18px]! whitespace-nowrap"
              icon={<Eye size={22} strokeWidth={2.4} aria-hidden />}
            >
              Huli ka, Ninong!
            </Button>
          )}
          <Button
            href={`/f/${fid}/sightings?ninong=${ninongId}`}
            variant="outline"
            color="green"
            size="md"
            className="h-14! flex-1 px-2!"
          >
            Sightings
          </Button>
        </div>
        {hint && (
          <p id="huli-hint" className="text-center text-[14px] font-bold text-muted">
            {hint}
          </p>
        )}

        <h2 className="mt-1 font-display text-[18px] font-extrabold text-red-dark">Latest sightings</h2>
        {seen.length === 0 && <p className="text-[14px] text-muted">Not seen yet! Ask your relatives to look out.</p>}
        <ul className="flex flex-col gap-2.5">
          {seen.slice(0, 3).map((s) => {
            const spotter = byId.get(s.spotter_id);
            return (
              <li
                key={s.id}
                className="flex items-center gap-2.5 rounded-2xl border-2 border-line bg-white px-3 py-2"
              >
                <Avatar {...(spotter ? avatarOf(spotter) : { name: "?" })} santaHat={false} size={36} frame="plain" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-extrabold">
                    {s.spotter_id === s.ninong_id ? "He said where he is!" : `${spotter?.nickname ?? "Someone"} spotted him`}
                  </div>
                  <div className="truncate text-[12px] text-muted">
                    {s.place_name} · {timeAgo(s.created_at, now)}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {me.role !== "inaanak" && ninongId !== userId && (
          <Link
            href={`/f/${fid}/report?ninong=${ninongId}`}
            className="mt-auto flex min-h-11 items-center justify-center pt-4 text-center text-[14px] font-extrabold text-red underline underline-offset-4"
          >
            See him somewhere? Snap a photo for the kids!
          </Link>
        )}
      </div>

      {shareMsg && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-6 z-40 mx-auto w-fit max-w-[440px] rounded-2xl bg-ink px-4 py-3 text-center text-[14px] font-bold text-white"
        >
          {shareMsg}
        </div>
      )}
    </main>
  );
}
