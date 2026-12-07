"use client";

import { Camera } from "lucide-react";
import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { StatusPill } from "@/components/ui/StatusPill";
import { lookingLine } from "@/lib/sightings";
import { posterStatus, type Link as GodchildLink } from "@/lib/status";
import { spottableNinongs } from "./ReportScreen";
import { avatarOf, latestByNinong, type Member, type Sighting } from "./useFamilyData";

/**
 * Ninongs this member can help spot (C1 list): every ninong in the game here except the viewer.
 * Spotted first (go now!), then wanted, then caught.
 */
export function lookoutRows(members: Member[], links: GodchildLink[], sightings: Sighting[] | undefined, userId: string, now: Date) {
  const byId = new Map(members.map((m) => [m.user_id, m]));
  const live = links.filter((l) => byId.has(l.inaanak_id));
  const latest = latestByNinong(sightings);
  const rows = spottableNinongs(members, live, userId).map((n) => {
    const his = live.filter((l) => l.ninong_id === n.user_id && l.status === "accepted");
    const status = posterStatus(his, latest.get(n.user_id)?.created_at ?? null, now);
    const line = lookingLine(
      his.map((l) => ({ name: byId.get(l.inaanak_id)!.nickname, caught: l.catch_status === "surrendered" })),
    );
    return { n, status, line };
  });
  const order = { spotted: 0, wanted: 1, caught: 2 } as const;
  rows.sort((a, b) => order[a.status] - order[b.status]);
  return rows;
}

export type LookoutRow = ReturnType<typeof lookoutRows>[number];

/** Big red "Snap him!" card (Spotter.dc.html). */
export function SnapCard({ fid, title, sub, ninong }: { fid: string; title: string; sub: string; ninong?: string }) {
  return (
    <Link
      href={`/f/${fid}/report${ninong ? `?ninong=${ninong}` : ""}`}
      className="flex items-center gap-3.5 rounded-[22px] bg-red p-4 text-white shadow-btn-red active:translate-y-[3px] active:shadow-none"
    >
      <span className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-white text-red">
        <Camera size={28} strokeWidth={2.2} aria-hidden />
      </span>
      <span>
        <span className="block font-display text-[21px] leading-[1.1] font-extrabold">{title}</span>
        <span className="block text-[13px] font-bold text-[#FFE3E3]">{sub}</span>
      </span>
    </Link>
  );
}

/** "Ninongs to look out for" heading + list; each row opens that ninong's Wanted poster (B2). */
export function LookoutList({ fid, rows, title = "Ninongs to look out for" }: { fid: string; rows: LookoutRow[]; title?: string }) {
  const stillWanted = rows.filter((r) => r.status !== "caught").length;
  return (
    <>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <h2 className="font-display text-[20px] font-extrabold text-red-dark">{title}</h2>
        {rows.length > 0 && <span className="shrink-0 text-[13px] font-bold text-muted">{stillWanted} wanted</span>}
      </div>
      <ul className="stagger flex flex-col gap-3">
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
    </>
  );
}
