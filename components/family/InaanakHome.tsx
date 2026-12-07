"use client";

import { Bell, Plus } from "lucide-react";
import { FamilySwitchButton } from "@/components/families/FamilySwitcher";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { BadgeBagIcon } from "@/components/ui/icons";
import { Lights } from "@/components/ui/Lights";
import { LoadingScreen } from "@/components/ui/Screen";
import { StatusPill } from "@/components/ui/StatusPill";
import { christmasCountdown, timeAgo } from "@/lib/dates";
import { cardStatus, caughtCount, joinNames } from "@/lib/status";
import { FamilyNav } from "./FamilyNav";
import { HostTools } from "./HostTools";
import { useMembership } from "./MemberGate";
import { NinongPicker } from "./NinongPicker";
import { useCatchCelebration } from "./useCatchCelebration";
import { avatarOf, latestByNinong, useLinks, useMembers, useSightings } from "./useFamilyData";
import { useNow } from "./useNow";

/** B1 "My Ninongs" (design/screens/Main.dc.html). */
export function InaanakHome() {
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const sightings = useSightings(fid);
  const now = useNow();
  const [skipped, setSkipped] = useState(false);
  useCatchCelebration(fid, userId, links.data);

  if (members.isPending || links.isPending) return <LoadingScreen />;

  const byId = new Map((members.data ?? []).map((m) => [m.user_id, m]));
  const mine = (links.data ?? []).filter((l) => l.inaanak_id === userId && byId.has(l.ninong_id));
  const accepted = mine.filter((l) => l.status === "accepted");
  const waiting = mine.filter((l) => l.status === "requested").map((l) => byId.get(l.ninong_id)!);
  const ninongsHere = (members.data ?? []).filter((m) => m.role === "ninong" && m.user_id !== userId);
  const unasked = ninongsHere.filter((n) => !mine.some((l) => l.ninong_id === n.user_id));

  // First time after joining: no ninongs picked yet -> show the picker right away.
  if (mine.length === 0 && ninongsHere.length > 0 && !skipped)
    return <NinongPicker kidId={userId} onDone={() => {}} onSkip={() => setSkipped(true)} />;

  const latest = latestByNinong(sightings.data);
  const { caught, total } = caughtCount(mine);
  const countdown = christmasCountdown(now);
  // Everyone who can spot my ninongs: relatives, other kids, and ninongs who aren't mine.
  const myNinongs = new Set(accepted.map((l) => l.ninong_id));
  const helpers = (members.data ?? []).filter((m) => m.user_id !== userId && !myNinongs.has(m.user_id)).length;

  return (
    <main className="flex min-h-dvh flex-1 flex-col">
      <header className="relative overflow-hidden rounded-b-[28px] bg-green px-5 pt-5 pb-[22px] text-white">
        <svg aria-hidden className="pointer-events-none absolute top-0 left-0 h-[140px] w-full opacity-35">
          <g fill="#FFFFFF">
            <circle cx="8%" cy="20" r="2.5" />
            <circle cx="23%" cy="60" r="2" />
            <circle cx="38%" cy="18" r="3" />
            <circle cx="54%" cy="70" r="2" />
            <circle cx="67%" cy="30" r="2.5" />
            <circle cx="85%" cy="90" r="2" />
            <circle cx="94%" cy="24" r="3" />
            <circle cx="15%" cy="110" r="2" />
            <circle cx="77%" cy="120" r="2.5" />
          </g>
        </svg>
        <Lights on="green" />
        <div className="relative mt-[22px] flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <svg aria-hidden width="38" height="38" viewBox="0 0 40 40" className="shrink-0">
              <polygon
                points="20,2 24.5,14 37,14 27,22 31,35 20,27 9,35 13,22 3,14 15.5,14"
                fill="#F4B400"
                stroke="#FFE08A"
                strokeWidth="1.5"
              />
              <circle cx="20" cy="19" r="4" fill="#C62828" />
            </svg>
            <div className="min-w-0">
              <div className="font-display text-[26px] leading-none font-extrabold">Wanted: Ninong</div>
              <FamilySwitchButton
                fid={fid}
                name={me.family_name}
                className="-my-2.5 inline-flex min-h-11 max-w-full items-center gap-1 text-[13px] font-extrabold text-mint"
              />
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link
              href={`/f/${fid}/badges`}
              aria-label="Badges"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/16"
            >
              <BadgeBagIcon size={22} strokeWidth={2} />
            </Link>
            <Link
              href={`/f/${fid}/alerts`}
              aria-label="Alerts"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/16"
            >
              <Bell size={22} strokeWidth={2} aria-hidden />
            </Link>
          </div>
        </div>
        <div className="relative mt-4 flex gap-2.5">
          <div className="flex-1 rounded-[18px] bg-white px-3.5 py-2.5 text-ink">
            <div className="text-[12px] font-extrabold tracking-[0.04em] text-red-dark">{countdown.label}</div>
            <div className="font-display text-[24px] leading-[1.1] font-extrabold">{countdown.value}</div>
          </div>
          <div className="flex-1 rounded-[18px] bg-gold px-3.5 py-2.5 text-ink">
            <div className="text-[12px] font-extrabold tracking-[0.04em]">NINONGS CAUGHT</div>
            <div className="font-display text-[24px] leading-[1.1] font-extrabold">
              {caught} of {total}
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-5 pt-[18px] pb-6">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="font-display text-[24px] font-extrabold text-red-dark">My Ninongs</h1>
          {helpers > 0 && (
            <span className="text-right text-[13px] font-extrabold text-green">
              {helpers} {helpers === 1 ? "relative" : "relatives"} helping you
            </span>
          )}
        </div>

        {accepted.length > 0 && (
          <ul className="stagger grid grid-cols-2 gap-3">
            {accepted.map((l) => {
              const n = byId.get(l.ninong_id)!;
              const seen = latest.get(n.user_id);
              const status = cardStatus(l, seen?.created_at ?? null, now);
              const line =
                status === "caught"
                  ? "Aguinaldo received!"
                  : seen
                    ? `${seen.place_name} · ${timeAgo(seen.created_at, now)}`
                    : "Not seen yet!";
              return (
                <li key={n.user_id}>
                  <Link
                    href={`/f/${fid}/wanted/${n.user_id}`}
                    className="flex h-full flex-col items-center overflow-hidden rounded-[20px] border-2 border-line bg-white pb-3"
                  >
                    <div className="w-full bg-red py-[3px] text-center font-display text-[14px] font-extrabold tracking-[0.18em] text-white">
                      WANTED
                    </div>
                    <Avatar {...avatarOf(n)} size={68} className="mt-4" />
                    <div className="mt-2 px-2 text-center font-display text-[18px] leading-[1.1] font-extrabold">
                      {n.nickname}
                    </div>
                    <StatusPill status={status} className="mt-1.5" />
                    <div className="mt-2 px-2 text-center text-[12px] leading-[1.3] text-muted">{line}</div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {accepted.length === 0 && (
          <div className="rounded-[20px] border-2 border-line bg-white px-4 py-5 text-center">
            <div className="font-display text-[20px] font-extrabold">
              {waiting.length ? "Almost ready!" : "No ninongs on your list yet"}
            </div>
            <p className="mt-1 text-[15px] text-muted">
              {waiting.length
                ? "Your ninongs show up here once they say yes."
                : ninongsHere.length
                  ? "Pick the ninongs you’re looking for."
                  : "When your ninongs join the family, you can pick them here."}
            </p>
          </div>
        )}

        {waiting.length > 0 && (
          <div className="flex items-center gap-2.5 rounded-[18px] border-2 border-dashed border-line bg-white/60 px-3 py-2.5">
            <div className="flex shrink-0 -space-x-2">
              {waiting.slice(0, 3).map((n) => (
                <Avatar key={n.user_id} {...avatarOf(n)} santaHat={false} size={32} />
              ))}
            </div>
            <p className="text-[13px] font-bold text-muted">
              Waiting for {joinNames(waiting.map((n) => n.nickname))} to say yes
            </p>
          </div>
        )}

        {unasked.length > 0 && (
          <Button
            href={`/f/${fid}/ninongs`}
            variant="outline"
            color="green"
            size="md"
            fullWidth
            icon={<Plus size={20} strokeWidth={2.8} aria-hidden />}
          >
            {mine.length ? "Add a ninong" : "Pick your ninongs"}
          </Button>
        )}

        <div className="mt-auto pt-3">
          <HostTools />
        </div>
      </div>

      <FamilyNav />
    </main>
  );
}
