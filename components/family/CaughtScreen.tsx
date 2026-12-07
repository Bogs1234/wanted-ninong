"use client";

import { Gift } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { caughtCount, joinNames } from "@/lib/status";
import { useMembership } from "./MemberGate";
import { markCelebrated } from "./useCatchCelebration";
import { avatarOf, useLinks, useMembers, useSightings } from "./useFamilyData";

/** Static confetti from the design (also the reduced-motion version). */
function StaticConfetti() {
  return (
    <svg aria-hidden viewBox="0 0 390 420" className="pointer-events-none absolute top-0 left-1/2 h-[420px] w-[390px] -translate-x-1/2">
      <rect x="30" y="40" width="10" height="18" rx="3" fill="#F4B400" transform="rotate(25 35 49)" />
      <rect x="340" y="60" width="10" height="18" rx="3" fill="#FFFFFF" transform="rotate(-30 345 69)" />
      <circle cx="90" cy="120" r="6" fill="#7FD3A1" />
      <rect x="300" y="160" width="12" height="12" rx="2" fill="#F4B400" transform="rotate(40 306 166)" />
      <circle cx="355" cy="250" r="5" fill="#FFFFFF" />
      <rect x="20" y="230" width="10" height="18" rx="3" fill="#7FD3A1" transform="rotate(-20 25 239)" />
      <circle cx="200" cy="30" r="5" fill="#FFE08A" />
      <rect x="250" y="20" width="10" height="16" rx="3" fill="#7FD3A1" transform="rotate(60 255 28)" />
      <circle cx="60" cy="330" r="4" fill="#F4B400" />
      <rect x="330" y="360" width="10" height="16" rx="3" fill="#FFE08A" transform="rotate(-50 335 368)" />
    </svg>
  );
}

const PIECES = Array.from({ length: 18 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i * 0.41) % 3.4,
  color: ["#F4B400", "#FFFFFF", "#7FD3A1", "#FFE08A"][i % 4],
  round: i % 3 === 0,
}));

/** Falling confetti. Hidden when the phone asks for reduced motion. */
function FallingConfetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      {PIECES.map((p, i) => (
        <span
          key={i}
          className={`absolute -top-6 block animate-confetti ${p.round ? "h-2.5 w-2.5 rounded-full" : "h-4 w-2.5 rounded-[3px]"}`}
          style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s` }}
        />
      ))}
    </div>
  );
}

/** B4 "HULI KA! You caught Ninong Jun!" (design/screens/Caught.dc.html). For the child he surrendered to. */
export function CaughtScreen() {
  const { ninongId } = useParams<{ ninongId: string }>();
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const sightings = useSightings(fid);

  const all = links.data ?? [];
  const myLink = all.find((l) => l.ninong_id === ninongId && l.inaanak_id === userId && l.status === "accepted");
  const caughtHim = myLink?.catch_status === "surrendered";

  useEffect(() => {
    if (caughtHim) markCelebrated(fid, ninongId);
  }, [caughtHim, fid, ninongId]);

  if (members.isPending || links.isPending) return <LoadingScreen />;

  const byId = new Map((members.data ?? []).map((m) => [m.user_id, m]));
  const ninong = byId.get(ninongId);
  if (!ninong || !caughtHim)
    return (
      <MessageScreen
        title="Not caught yet!"
        body="Keep looking. When Ninong surrenders to you, the party happens here!"
        action={
          <Button fullWidth color="gold" href={`/f/${fid}`}>
            Back to Watch List
          </Button>
        }
      />
    );

  const looking = all
    .filter((l) => l.ninong_id === ninongId && l.status === "accepted" && l.inaanak_id !== userId && l.catch_status !== "surrendered")
    .map((l) => byId.get(l.inaanak_id)?.nickname)
    .filter((n): n is string => !!n);
  const s = myLink!.huli_sighting ? (sightings.data ?? []).find((x) => x.id === myLink!.huli_sighting) : undefined;
  const spotter = s ? byId.get(s.spotter_id) : undefined;
  const { caught, total } = caughtCount(all.filter((l) => l.inaanak_id === userId));
  const badge = caught >= total && total > 1 ? "You caught them all!" : caught === 1 ? "New badge: Ninong Hunter" : "Ninong Hunter";

  return (
    <main className="relative flex min-h-dvh flex-1 flex-col items-center overflow-hidden bg-red px-6 pt-14 pb-7 text-white">
      <StaticConfetti />
      <FallingConfetti />

      <h1 className="relative animate-stamp text-center font-display text-[58px] leading-none font-extrabold">HULI KA!</h1>
      <div className="relative mt-1 text-center font-display text-[22px] font-bold">You caught {ninong.nickname}!</div>
      <div className="relative mt-2 rounded-full bg-white/18 px-3 py-[5px] text-center text-[14px] font-extrabold">
        {looking.length === 0
          ? "Everyone caught him!"
          : `${joinNames(looking)} ${looking.length === 1 ? "is" : "are"} still looking`}
      </div>

      <div className="relative mt-[26px] animate-pop [animation-delay:250ms]">
        <Avatar
          {...avatarOf(ninong)}
          santaHat={false}
          size={150}
          frame="plain"
          className="rounded-full border-[6px] border-white bg-red-dark"
        />
        <svg aria-hidden viewBox="0 0 46 34" className="absolute -top-9 left-[74px] h-[70px] w-24 origin-bottom-left rotate-[18deg] animate-sway">
          <path d="M4 28 C10 8, 26 2, 38 10 L30 26 Z" fill="#17603A" />
          <rect x="1" y="24" width="34" height="9" rx="4.5" fill="#FFFFFF" />
          <circle cx="40" cy="10" r="5" fill="#FFFFFF" />
        </svg>
        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 -rotate-10 animate-stamp rounded-[10px] border-[3px] border-white bg-gold [animation-delay:650ms] px-4 py-0.5 font-display text-[22px] font-extrabold tracking-[0.14em] text-ink">
          CAUGHT
        </div>
      </div>

      {s && (
        <div className="relative mt-5 text-center text-[15px] font-bold text-[#FFE3E3]">
          {s.spotter_id === s.ninong_id
            ? `He told everyone he was at ${s.place_name}`
            : `Spotted by ${spotter?.nickname ?? "someone"} at ${s.place_name}`}
        </div>
      )}

      <div className="relative mt-[22px] flex w-full flex-col gap-3 rounded-[22px] bg-cream p-4 text-ink">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] bg-green text-white">
            <Gift size={26} strokeWidth={2.2} aria-hidden />
          </div>
          <div>
            <div className="font-display text-[18px] leading-[1.1] font-extrabold">Ninong surrendered!</div>
            <div className="text-[13px] font-semibold text-muted">Aguinaldo is on the way. Say “Thank you, Ninong!”</div>
          </div>
        </div>
        <div className="h-0.5 bg-line" />
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] bg-gold">
            <svg aria-hidden width="26" height="26" viewBox="0 0 40 40">
              <polygon points="20,3 24.5,14 36,14 27,21.5 30.5,34 20,26.5 9.5,34 13,21.5 4,14 15.5,14" fill="#FFFFFF" />
            </svg>
          </div>
          <div>
            <div className="font-display text-[18px] leading-[1.1] font-extrabold">{badge}</div>
            <div className="text-[13px] font-semibold text-muted">
              {me.nickname} has caught {caught} of {total} {total === 1 ? "ninong" : "ninongs"}
            </div>
          </div>
        </div>
      </div>

      <div className="min-h-8 flex-1" />
      <div className="relative flex w-full flex-col gap-2.5">
        <Button href={`/f/${fid}/sightings`} color="gold" fullWidth className="h-[58px]! text-[19px]!">
          Tell the family!
        </Button>
        <Link
          href={`/f/${fid}`}
          className="flex h-[52px] items-center justify-center rounded-[20px] border-[3px] border-white font-display text-[17px] font-extrabold"
        >
          Back to Watch List
        </Link>
      </div>
    </main>
  );
}
