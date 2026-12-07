"use client";

import { Bell, ChevronRight, Megaphone, Shield } from "lucide-react";
import { FamilySwitchButton } from "@/components/families/FamilySwitcher";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { Lights } from "@/components/ui/Lights";
import { LoadingScreen } from "@/components/ui/Screen";
import type { CatchStatus } from "@/lib/status";
import { caughtCount, joinNames } from "@/lib/status";
import { FamilyNav } from "./FamilyNav";
import { HostTools } from "./HostTools";
import { LookoutList, lookoutRows, SnapCard } from "./LookoutList";
import { useMembership } from "./MemberGate";
import { avatarOf, useLinks, useMembers, useSightings } from "./useFamilyData";
import { useNow } from "./useNow";

const KID_STATUS: Record<CatchStatus, { pill: string; note: string; cls: string }> = {
  surrendered: { pill: "Caught you", note: "Aguinaldo given", cls: "bg-caught-bg text-caught-fg" },
  huli_sent: { pill: "Huli ka!", note: "Waiting for you to surrender", cls: "bg-wanted-bg text-wanted-fg" },
  looking: { pill: "Still looking", note: "Hasn’t found you yet", cls: "bg-spotted-bg text-spotted-fg" },
};

/** E3 Ninong home "My inaanaks" (design/screens/NinongHome.dc.html). */
export function NinongHome() {
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const sightings = useSightings(fid);
  const now = useNow();

  if (members.isPending || links.isPending) return <LoadingScreen />;

  const byId = new Map((members.data ?? []).map((m) => [m.user_id, m]));
  const mine = (links.data ?? []).filter((l) => l.ninong_id === userId && byId.has(l.inaanak_id));
  const accepted = mine.filter((l) => l.status === "accepted");
  const asking = mine.filter((l) => l.status === "requested").map((l) => byId.get(l.inaanak_id)!);
  const { caught, total } = caughtCount(mine);
  const lookout = lookoutRows(members.data ?? [], links.data ?? [], sightings.data, userId, now);

  // Newest "Huli ka!" first. D2 opens from here.
  const huli = accepted
    .filter((l) => l.catch_status === "huli_sent")
    .sort((a, b) => (b.huli_sent_at ?? "").localeCompare(a.huli_sent_at ?? ""));
  const huliNames = joinNames(huli.map((l) => byId.get(l.inaanak_id)!.nickname));
  const huliSighting = huli[0]?.huli_sighting
    ? (sightings.data ?? []).find((s) => s.id === huli[0].huli_sighting)
    : undefined;
  const huliSpotter = huliSighting ? byId.get(huliSighting.spotter_id) : undefined;

  const progressText =
    total === 0
      ? "No inaanaks are looking for you yet"
      : total === 1
        ? caught
          ? "Your inaanak here caught you"
          : "Your inaanak here is still looking"
        : `${caught} of your ${total} inaanaks here caught you`;

  return (
    <main className="flex min-h-dvh flex-1 flex-col">
      <header className="relative rounded-b-[28px] bg-gold-dark px-5 pb-5 text-white">
        <Lights on="gold" />
        <div className="mt-11 flex items-center gap-3">
          <FamilySwitchButton
            fid={fid}
            name={me.family_name}
            iconSize={16}
            className="inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-2 text-[14px] font-extrabold"
          />
          <Link
            href={`/settings/hiding?from=${fid}`}
            aria-label="Hiding rules"
            className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20"
          >
            <Shield size={22} strokeWidth={2} aria-hidden />
          </Link>
          <Link
            href={`/f/${fid}/alerts`}
            aria-label="Alerts"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20"
          >
            <Bell size={22} strokeWidth={2} aria-hidden />
          </Link>
        </div>
        <h1 className="mt-2.5 font-display text-[30px] leading-[1.05] font-extrabold">Hi, {me.nickname}!</h1>
        <div className="text-[15px] font-bold text-paper">{progressText}</div>
        {total > 0 && (
          <div
            role="progressbar"
            aria-label="Inaanaks who caught you"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={caught}
            className="mt-2.5 h-3 overflow-hidden rounded-md bg-white/25"
          >
            <div className="h-full rounded-md bg-white" style={{ width: `${(caught / total) * 100}%` }} />
          </div>
        )}
      </header>

      <div className="flex flex-1 flex-col gap-3 px-5 pt-4 pb-6">
        {asking.length > 0 && (
          <Link
            href={`/f/${fid}/accept`}
            className="flex items-center gap-3 rounded-[20px] bg-gold px-3.5 py-3 text-ink shadow-btn-gold"
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-white text-gold-dark">
              <Megaphone size={24} strokeWidth={2.4} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[18px] leading-[1.1] font-extrabold">
                {joinNames(asking.map((k) => k.nickname))} {asking.length === 1 ? "wants" : "want"} you!
              </span>
              <span className="block text-[13px] font-bold">Tap to see the challenge</span>
            </span>
            <ChevronRight size={22} strokeWidth={2.6} aria-hidden />
          </Link>
        )}

        {huli.length > 0 && (
          <Link
            href={`/f/${fid}/huli/${huli[0].huli_sighting ?? "latest"}`}
            className="flex items-center gap-3 rounded-[20px] bg-red px-3.5 py-3 text-white shadow-btn-red"
          >
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-white text-red">
              <Bell size={24} strokeWidth={2.4} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[18px] leading-[1.1] font-extrabold">
                {huliNames} {huli.length === 1 ? "says" : "say"} “Huli ka!”
              </span>
              {huliSighting && (
                <span className="block text-[13px] font-bold text-[#FFE3E3]">
                  {huliSighting.spotter_id === userId
                    ? `You posted that you're at ${huliSighting.place_name}`
                    : `${huliSpotter?.nickname ?? "Someone"} spotted you at ${huliSighting.place_name}`}
                </span>
              )}
            </span>
          </Link>
        )}

        <h2 className="mt-1 font-display text-[20px] font-extrabold text-red-dark">My inaanaks here</h2>
        {accepted.length === 0 && (
          <div className="rounded-[18px] border-2 border-line bg-white px-4 py-5 text-center text-[15px] text-muted">
            {asking.length
              ? "Accept the challenge to start the game!"
              : "No inaanaks picked you yet. When they do, you’ll get to say yes here."}
          </div>
        )}
        <ul className="stagger flex flex-col gap-3">
          {accepted.map((l) => {
            const kid = byId.get(l.inaanak_id)!;
            const s = KID_STATUS[l.catch_status];
            return (
              <li
                key={kid.user_id}
                className="flex items-center gap-3 rounded-[18px] border-2 border-line bg-white px-3 py-2.5"
              >
                <Avatar {...avatarOf(kid)} santaHat={false} size={46} frame="plain" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-[17px] leading-[1.1] font-extrabold">{kid.nickname}</div>
                  <div className="text-[12px] font-bold text-muted">{s.note}</div>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-extrabold ${s.cls}`}>{s.pill}</span>
              </li>
            );
          })}
        </ul>

        {/* Pa-huli (Dec 7): once he's in the game, he can tell his inaanaks where he is. */}
        {accepted.length > 0 && caught < total && (
          <div className="mt-1">
            <SnapCard fid={fid} ninong={userId} title="Pa-huli? Post where you are" sub="Your inaanaks will know right away" />
          </div>
        )}

        {/* A ninong can also spot the OTHER ninongs here, like a relative (C1/C2). */}
        {lookout.length > 0 && (
          <>
            <div className="mt-3">
              <SnapCard fid={fid} title="See another ninong? Snap him!" sub="Help his inaanaks catch him" />
            </div>
            <LookoutList fid={fid} rows={lookout} title="Other ninongs to look out for" />
          </>
        )}

        <div className="mt-auto flex flex-col gap-3 pt-3">
          <HostTools />
        </div>
      </div>

      <FamilyNav />
    </main>
  );
}
