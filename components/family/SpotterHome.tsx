"use client";

import { Bell, User } from "lucide-react";
import Link from "next/link";
import { FamilySwitchButton } from "@/components/families/FamilySwitcher";
import { Avatar } from "@/components/ui/Avatar";
import { Lights } from "@/components/ui/Lights";
import { LoadingScreen } from "@/components/ui/Screen";
import { isSpotterRole, ROLE_INFO } from "@/lib/roles";
import { helpedCatchCount } from "@/lib/sightings";
import { FamilyNav } from "./FamilyNav";
import { HostTools } from "./HostTools";
import { LookoutList, lookoutRows, SnapCard } from "./LookoutList";
import { useMembership } from "./MemberGate";
import { avatarOf, useLinks, useMembers, useSightings } from "./useFamilyData";
import { useNow } from "./useNow";

/** C1 Relative / Friend "Lookout list" (design/screens/Spotter.dc.html). */
export function SpotterHome() {
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const sightings = useSightings(fid);
  const now = useNow();

  if (members.isPending || links.isPending) return <LoadingScreen />;

  const all = members.data ?? [];
  const byId = new Map(all.map((m) => [m.user_id, m]));
  const myself = byId.get(userId);
  const allLinks = (links.data ?? []).filter((l) => byId.has(l.inaanak_id));
  const mySightings = (sightings.data ?? []).filter((s) => s.spotter_id === userId).map((s) => s.id);
  const helped = helpedCatchCount(allLinks, mySightings);
  const rows = lookoutRows(all, allLinks, sightings.data, userId, now);

  return (
    <main className="flex min-h-dvh flex-1 flex-col">
      <header className="relative overflow-hidden rounded-b-[28px] bg-green px-5 pb-[22px] text-white">
        <Lights on="green" />
        <div className="flex items-center gap-3 pt-[46px]">
          <Avatar
            {...(myself ? avatarOf(myself) : { name: me.nickname })}
            santaHat={false}
            size={52}
            frame="plain"
            className="rounded-full bg-white"
          />
          <div className="min-w-0">
            <h1 className="font-display text-[26px] leading-[1.05] font-extrabold break-words">Hi, {me.nickname}!</h1>
            <div className="flex min-w-0 items-center gap-1 text-[14px] font-bold text-mint">
              <span className="shrink-0">{isSpotterRole(me.role) ? "Spotter" : ROLE_INFO[me.role].label} ·</span>
              <FamilySwitchButton
                fid={fid}
                name={me.family_name}
                className="-my-2.5 inline-flex min-h-11 min-w-0 items-center gap-1 font-extrabold"
              />
            </div>
          </div>
          <Link
            href={`/me?from=${fid}`}
            aria-label="Me"
            className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/16"
          >
            <User size={22} strokeWidth={2} aria-hidden />
          </Link>
          <Link
            href={`/f/${fid}/alerts`}
            aria-label="Alerts"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/16"
          >
            <Bell size={22} strokeWidth={2} aria-hidden />
          </Link>
        </div>
        <div className="mt-3.5 flex items-center gap-2.5 rounded-2xl bg-white/14 px-3.5 py-2.5">
          <svg aria-hidden width="26" height="26" viewBox="0 0 40 40" className="flex-none">
            <polygon points="20,3 24.5,14 36,14 27,21.5 30.5,34 20,26.5 9.5,34 13,21.5 4,14 15.5,14" fill="#F4B400" />
          </svg>
          <p className="text-[14px] font-bold">
            {helped > 0 ? (
              <>
                You’ve helped catch{" "}
                <span className="font-extrabold text-gold-light">
                  {helped} {helped === 1 ? "ninong" : "ninongs"}
                </span>{" "}
                this Christmas!
              </>
            ) : (
              "Snap a ninong and help the kids catch him this Christmas!"
            )}
          </p>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-5 pt-4 pb-6">
        <SnapCard fid={fid} title="See a ninong? Snap him!" sub="His inaanaks will know right away" />

        <LookoutList fid={fid} rows={rows} />
        {rows.length === 0 && (
          <div className="rounded-[18px] border-2 border-line bg-white px-4 py-5 text-center">
            <div className="font-display text-[19px] font-extrabold">No ninongs to look for yet</div>
            <p className="mt-1 text-[15px] text-muted">They show up here once a ninong accepts the kids’ challenge.</p>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-3 pt-3">
          <HostTools />
        </div>
      </div>

      <FamilyNav />
    </main>
  );
}
