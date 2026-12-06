"use client";

import { ChevronRight, Megaphone } from "lucide-react";
import Link from "next/link";
import { AlertsCard } from "@/components/pwa/AlertsCard";
import { Lights } from "@/components/ui/Lights";
import { BackButton } from "@/components/ui/Screen";
import { joinNames, pendingHuli } from "@/lib/status";
import { FamilyNav } from "./FamilyNav";
import { useMembership } from "./MemberGate";
import { useLinks, useMembers } from "./useFamilyData";

/**
 * Alerts: "Turn on alerts" for this phone (Phase 5), for every role.
 * A ninong with a waiting "Huli ka!" also sees a big red card that opens it (D2).
 */
export function AlertsScreen() {
  const { fid, me } = useMembership();
  const why =
    me.role === "ninong"
      ? "Know right away when an inaanak says “Huli ka!” or wants you on their Wanted list."
      : me.role === "inaanak"
        ? "Know right away when someone spots your ninong, and when he surrenders."
        : me.is_host
          ? "Know right away when someone asks to join the family."
          : "Get a heads-up from the family game.";

  return (
    <main className="relative flex min-h-dvh flex-1 flex-col bg-cream">
      <Lights on="cream" />
      <header className="flex items-center gap-3 px-5 pt-[38px] pb-2.5">
        {me.role !== "ninong" && <BackButton href={`/f/${fid}`} />}
        <div className="min-w-0">
          <h1 className="font-display text-[28px] leading-tight font-extrabold text-red-dark">Alerts</h1>
          <p className="truncate text-[14px] font-bold text-muted">{me.family_name}</p>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-5 pt-2 pb-6">
        {me.role === "ninong" && <HuliWaiting />}
        <AlertsCard why={why} />
      </div>

      <FamilyNav active={`/f/${fid}/alerts`} />
    </main>
  );
}

/** Ninong: the newest waiting "Huli ka!", like the banner on his home. */
function HuliWaiting() {
  const { fid, userId } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  if (!members.data || !links.data) return null;
  const byId = new Map(members.data.map((m) => [m.user_id, m]));
  const pending = pendingHuli(links.data, userId, new Set(byId.keys()));
  if (pending.length === 0)
    return (
      <p className="rounded-[20px] border-2 border-dashed border-line px-4 py-3.5 text-[15px] leading-snug font-bold text-muted">
        No “Huli ka!” right now. When an inaanak finds you, it shows up here.
      </p>
    );
  const names = joinNames(pending.map((l) => byId.get(l.inaanak_id)?.nickname ?? "An inaanak"));
  return (
    <Link
      href={`/f/${fid}/huli/${pending[0].huli_sighting ?? "latest"}`}
      className="flex items-center gap-3 rounded-[20px] bg-red px-3.5 py-3 text-white shadow-btn-red"
    >
      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/18">
        <Megaphone size={22} strokeWidth={2.4} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[19px] leading-tight font-extrabold">Huli ka, Ninong!</span>
        <span className="block text-[14px] font-bold">{names} found you. Tap to see.</span>
      </span>
      <ChevronRight size={22} strokeWidth={2.6} aria-hidden className="shrink-0" />
    </Link>
  );
}
