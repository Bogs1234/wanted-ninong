"use client";

/* eslint-disable @next/next/no-img-element -- short-lived signed URL */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Lights } from "@/components/ui/Lights";
import { LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { StatusPill } from "@/components/ui/StatusPill";
import { timeAgo } from "@/lib/dates";
import { isSpotterRole } from "@/lib/roles";
import { joinNames } from "@/lib/status";
import { useMembership } from "./MemberGate";
import { useLinks, useMembers, useSightingPhotos, useSightings } from "./useFamilyData";
import { useNow } from "./useNow";

function Wreath() {
  return (
    <svg role="img" aria-label="Christmas wreath with a check mark" width="190" height="200" viewBox="0 0 190 200" className="mt-[80px] shrink-0">
      <circle cx="95" cy="92" r="72" fill="none" stroke="#0E3F26" strokeWidth="34" />
      <circle cx="95" cy="92" r="72" fill="none" stroke="#2E8A55" strokeWidth="24" strokeDasharray="10 6" />
      <g fill="#C62828">
        <circle cx="40" cy="60" r="6" />
        <circle cx="150" cy="56" r="6" />
        <circle cx="30" cy="110" r="6" />
        <circle cx="160" cy="112" r="6" />
        <circle cx="95" cy="20" r="6" />
      </g>
      <g fill="#F4B400">
        <circle cx="66" cy="30" r="5" />
        <circle cx="126" cy="30" r="5" />
        <circle cx="58" cy="150" r="5" />
      </g>
      <circle cx="95" cy="92" r="40" fill="#FFFFFF" />
      <path d="M76 93 l13 13 l26 -28" stroke="#17603A" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M95 162 L70 190 L82 166 Z M95 162 L120 190 L108 166 Z" fill="#C62828" />
      <circle cx="95" cy="162" r="9" fill="#C62828" />
    </svg>
  );
}

/** C3 "Sighting sent!" (design/screens/Posted.dc.html). */
export function SentScreen() {
  const sid = useSearchParams().get("s");
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const sightings = useSightings(fid);
  const now = useNow();
  const s = (sightings.data ?? []).find((x) => x.id === sid) ?? null;
  const photos = useSightingPhotos(fid, [s?.photo_path]);

  if (members.isPending || links.isPending || sightings.isPending) return <LoadingScreen />;

  const home = `/f/${fid}`;
  const backLabel = isSpotterRole(me.role) ? "Back to Lookout" : me.role === "inaanak" ? "Back to Watch List" : "Back home";
  if (!s)
    return (
      <MessageScreen
        title="We can't find that sighting"
        body="It may have been removed. Check the Sightings for the latest news!"
        action={
          <Button fullWidth color="gold" href={`/f/${fid}/sightings`}>
            See Sightings
          </Button>
        }
      />
    );

  const byId = new Map((members.data ?? []).map((m) => [m.user_id, m]));
  const ninong = byId.get(s.ninong_id);
  // Who gets the news (spec §9): his accepted inaanaks here, not the spotter.
  const kids = (links.data ?? [])
    .filter((l) => l.ninong_id === s.ninong_id && l.status === "accepted" && l.inaanak_id !== userId)
    .map((l) => byId.get(l.inaanak_id)?.nickname)
    .filter((n): n is string => !!n);
  const photoUrl = s.photo_path ? photos.data?.get(s.photo_path) : null;
  const when = timeAgo(s.created_at, now);

  return (
    <main className="relative flex min-h-dvh flex-1 flex-col items-center bg-green px-6 pb-7 text-white">
      <Lights on="green" />
      <Wreath />
      <h1 className="mt-[18px] animate-stamp font-display text-[40px] leading-none font-extrabold">Sighting sent!</h1>
      <p className="mt-2 text-center text-[16px] leading-[1.45] font-semibold text-[#E6F5EC]" role="status">
        {kids.length > 0
          ? `${joinNames(kids)} just got the news. Now they can send their “Huli ka!”`
          : "Thanks for looking out! His inaanaks will see it in Sightings."}
      </p>

      <div className="mt-[22px] flex w-full items-center gap-3 rounded-[20px] bg-cream p-3 text-ink">
        <div className="flex h-16 w-16 flex-none items-end justify-center overflow-hidden rounded-[14px] bg-mint">
          {photoUrl ? (
            <img src={photoUrl} alt={`Photo of ${ninong?.nickname ?? "Ninong"}`} className="h-full w-full object-cover" />
          ) : (
            <svg aria-hidden width="56" height="56" viewBox="0 0 56 56">
              <circle cx="28" cy="26" r="12" fill="#E7B48A" />
              <path d="M16 20 C20 6, 36 4, 42 14 L38 18 Z" fill="#C62828" />
              <rect x="14" y="16" width="28" height="6" rx="3" fill="#FFFFFF" />
              <path d="M10 56 C10 40, 46 40, 46 56 Z" fill="#17603A" />
            </svg>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-[18px] leading-[1.1] font-extrabold">{ninong?.nickname ?? "Ninong"}</div>
          <div className="text-[13px] font-bold break-words text-muted">{s.place_name}</div>
          <div className="text-[13px] font-bold text-muted">{when === "just now" ? "Just now" : when}</div>
        </div>
        <StatusPill status="spotted" />
      </div>

      <div className="min-h-8 flex-1" />
      <div className="flex w-full flex-col gap-2.5">
        <Button href={`/f/${fid}/sightings`} color="gold" fullWidth className="h-[58px]! text-[19px]!">
          See it in Sightings
        </Button>
        <Link
          href={home}
          className="flex h-[52px] items-center justify-center rounded-[20px] border-[3px] border-white font-display text-[17px] font-extrabold"
        >
          {backLabel}
        </Link>
      </div>
    </main>
  );
}
