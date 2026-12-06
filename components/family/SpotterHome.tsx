"use client";

import { Bell, Camera } from "lucide-react";
import Link from "next/link";
import { FamilySwitchButton } from "@/components/families/FamilySwitcher";
import { PhonePrompt } from "@/components/settings/PhonePrompt";
import { Avatar } from "@/components/ui/Avatar";
import { Lights } from "@/components/ui/Lights";
import { LoadingScreen } from "@/components/ui/Screen";
import { StatusPill } from "@/components/ui/StatusPill";
import { ROLE_INFO } from "@/lib/roles";
import { helpedCatchCount, lookingLine } from "@/lib/sightings";
import { posterStatus } from "@/lib/status";
import { FamilyNav } from "./FamilyNav";
import { HostTools } from "./HostTools";
import { useMembership } from "./MemberGate";
import { spottableNinongs } from "./ReportScreen";
import { avatarOf, latestByNinong, useLinks, useMembers, useSightings } from "./useFamilyData";
import { useNow } from "./useNow";

/** C1 Relative "Lookout list" (design/screens/Spotter.dc.html). */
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
  const latest = latestByNinong(sightings.data);
  const mySightings = (sightings.data ?? []).filter((s) => s.spotter_id === userId).map((s) => s.id);
  const helped = helpedCatchCount(allLinks, mySightings);

  const rows = spottableNinongs(all, allLinks, userId).map((n) => {
    const his = allLinks.filter((l) => l.ninong_id === n.user_id && l.status === "accepted");
    const status = posterStatus(his, latest.get(n.user_id)?.created_at ?? null, now);
    const line = lookingLine(
      his.map((l) => ({ name: byId.get(l.inaanak_id)!.nickname, caught: l.catch_status === "surrendered" })),
    );
    return { n, status, line };
  });
  // Spotted first (go now!), then wanted, then caught.
  const order = { spotted: 0, wanted: 1, caught: 2 } as const;
  rows.sort((a, b) => order[a.status] - order[b.status]);
  const stillWanted = rows.filter((r) => r.status !== "caught").length;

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
              <span className="shrink-0">{me.role === "relative" ? "Spotter" : ROLE_INFO[me.role].label} ·</span>
              <FamilySwitchButton
                fid={fid}
                name={me.family_name}
                className="-my-2.5 inline-flex min-h-11 min-w-0 items-center gap-1 font-extrabold"
              />
            </div>
          </div>
          <Link
            href={`/f/${fid}/alerts`}
            aria-label="Alerts"
            className="ml-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/16"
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
        <Link
          href={`/f/${fid}/report`}
          className="flex items-center gap-3.5 rounded-[22px] bg-red p-4 text-white shadow-btn-red active:translate-y-[3px] active:shadow-none"
        >
          <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-white text-red">
            <Camera size={28} strokeWidth={2.2} aria-hidden />
          </span>
          <span>
            <span className="block font-display text-[21px] leading-[1.1] font-extrabold">See a ninong? Snap him!</span>
            <span className="block text-[13px] font-bold text-[#FFE3E3]">His inaanaks will know right away</span>
          </span>
        </Link>

        <div className="mt-1 flex items-baseline justify-between gap-2">
          <h2 className="font-display text-[20px] font-extrabold text-red-dark">Ninongs to look out for</h2>
          {rows.length > 0 && <span className="shrink-0 text-[13px] font-bold text-muted">{stillWanted} wanted</span>}
        </div>

        {rows.length === 0 ? (
          <div className="rounded-[18px] border-2 border-line bg-white px-4 py-5 text-center">
            <div className="font-display text-[19px] font-extrabold">No ninongs to look for yet</div>
            <p className="mt-1 text-[15px] text-muted">They show up here once a ninong accepts the kids’ challenge.</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map(({ n, status, line }) => (
              <li key={n.user_id}>
                <Link
                  href={`/f/${fid}/wanted/${n.user_id}`}
                  className="flex items-center gap-3 rounded-[18px] border-2 border-line bg-white px-3 py-2.5"
                >
                  <Avatar {...avatarOf(n)} size={48} frame="plain" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-[17px] leading-[1.1] font-extrabold">{n.nickname}</div>
                    <div className="text-[12px] font-bold text-muted">{line}</div>
                  </div>
                  <StatusPill status={status} />
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-col gap-3 pt-3">
          <PhonePrompt fid={fid} />
          <HostTools />
        </div>
      </div>

      <FamilyNav />
    </main>
  );
}
