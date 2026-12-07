"use client";

/* eslint-disable @next/next/no-img-element -- short-lived signed URL */
import { useQueryClient } from "@tanstack/react-query";
import { Gift } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Lights } from "@/components/ui/Lights";
import { LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { Sheet } from "@/components/ui/Sheet";
import { timeAgo } from "@/lib/dates";
import { friendlyError } from "@/lib/errors";
import { joinNames, pendingHuli } from "@/lib/status";
import { createClient } from "@/lib/supabase/client";
import { useMembership } from "./MemberGate";
import { avatarOf, keys, useLinks, useMembers, useSightingPhotos, useSightings, type Member } from "./useFamilyData";
import { useNow } from "./useNow";

type Done = { kind: "surrendered"; names: string } | { kind: "removed" };

/** D2 "Huli ka, Ninong!" (design/screens/Alert.dc.html). Ninong only. */
export function HuliAlert() {
  const { sightingId } = useParams<{ sightingId: string }>();
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const sightings = useSightings(fid);
  const now = useNow();
  const router = useRouter();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  const byId = new Map((members.data ?? []).map((m) => [m.user_id, m]));
  const pending = pendingHuli(links.data ?? [], userId, new Set(byId.keys()));
  const visible = sightings.data ?? [];
  const sighting =
    visible.find((s) => s.id === sightingId && s.ninong_id === userId) ??
    visible.find((s) => s.id === pending[0]?.huli_sighting) ??
    null;
  const photos = useSightingPhotos(fid, [sighting?.photo_path]);

  if (members.isPending || links.isPending || sightings.isPending) return <LoadingScreen />;

  const home = `/f/${fid}`;
  const backHome = (
    <Button fullWidth color="gold" href={home}>
      Back home
    </Button>
  );

  if (me.role !== "ninong")
    return <MessageScreen title="This is for ninongs" body="Only a ninong gets Huli ka alerts." action={backHome} />;

  if (done?.kind === "surrendered")
    return (
      <MessageScreen
        title="Salamat, Ninong!"
        body={`You surrendered to ${done.names}. Time for aguinaldo! Give it in person, by GCash, or at Noche Buena.`}
        action={backHome}
      />
    );
  if (done?.kind === "removed")
    return (
      <MessageScreen
        title="Photo removed"
        body="Nobody in the family can see it now. Kids who used it can look for you again."
        action={backHome}
      />
    );

  if (pending.length === 0)
    return (
      <MessageScreen
        title="No Huli ka right now"
        body="When an inaanak finds you, the alert shows up here."
        action={backHome}
      />
    );

  const kids = pending.map((l) => byId.get(l.inaanak_id)!) as Member[];
  const names = joinNames(kids.map((k) => k.nickname));
  const spotter = sighting ? byId.get(sighting.spotter_id) : undefined;
  const photoUrl = sighting?.photo_path ? photos.data?.get(sighting.photo_path) : null;

  async function surrender() {
    setBusy(true);
    setErr(null);
    // Exactly the kids on screen: a Huli ka that arrives later isn't surrendered to unseen.
    const { data, error } = await createClient().rpc("surrender", { fid, inaanaks: kids.map((k) => k.user_id) });
    setBusy(false);
    if (error) return setErr(friendlyError(error));
    if (data) setDone({ kind: "surrendered", names });
    else setErr("Nothing to surrender right now. Check again in a bit!");
    qc.invalidateQueries({ queryKey: keys.links(fid) });
  }

  async function removePhoto() {
    if (!sighting) return;
    setBusy(true);
    setErr(null);
    const { error } = await createClient().rpc("hide_sighting", { sid: sighting.id });
    setBusy(false);
    setConfirming(false);
    if (error) return setErr(friendlyError(error));
    // Kids whose Huli ka came from another post are still waiting: show that one next.
    const rest = pending.find((l) => l.huli_sighting !== sighting.id);
    if (rest) router.replace(`/f/${fid}/huli/${rest.huli_sighting ?? "latest"}`);
    else setDone({ kind: "removed" });
    qc.invalidateQueries({ queryKey: keys.links(fid) });
    qc.invalidateQueries({ queryKey: keys.sightings(fid) });
  }

  return (
    <main className="relative flex min-h-dvh flex-1 flex-col items-center overflow-hidden bg-night px-[22px] pb-7 text-white">
      <Lights on="green" />
      <svg aria-hidden className="pointer-events-none absolute top-10 left-0 h-[260px] w-full opacity-50">
        <g fill="#FFFFFF">
          <circle cx="10%" cy="30" r="2.5" />
          <circle cx="31%" cy="80" r="2" />
          <circle cx="87%" cy="40" r="3" />
          <circle cx="77%" cy="150" r="2" />
          <circle cx="15%" cy="190" r="2.5" />
          <circle cx="51%" cy="12" r="2" />
          <circle cx="92%" cy="220" r="2" />
        </g>
      </svg>

      <div className="relative mt-[52px] rounded-full bg-white/14 px-3 py-[5px] text-[12px] font-extrabold">
        from {me.family_name}
      </div>
      <div className="relative mt-2.5 text-center text-[14px] font-extrabold tracking-[0.1em] text-gold-light uppercase">
        {names} found you
      </div>
      <h1 className="relative mt-1.5 animate-stamp text-center font-display text-[50px] leading-[0.95] font-extrabold">
        Huli ka,
        <br />
        Ninong!
      </h1>

      <div className="relative mt-4 flex -space-x-3">
        {kids.slice(0, 5).map((k) => (
          <Avatar key={k.user_id} {...avatarOf(k)} santaHat={false} size={54} frame="plain" className="rounded-full ring-3 ring-night" />
        ))}
      </div>

      <div className="relative mt-[18px] w-full rounded-[22px] bg-cream p-3 text-ink">
        <div className="relative h-[140px] overflow-hidden rounded-2xl bg-mint">
          {photoUrl ? (
            <img src={photoUrl} alt="The photo of you" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center px-4 text-center text-[14px] font-bold text-muted">
              {sighting ? "One moment..." : "No photo for this one"}
            </div>
          )}
        </div>
        {sighting ? (
          <>
            <div className="mt-2.5 text-[15px] font-extrabold">
              {sighting.spotter_id === sighting.ninong_id
                ? `You posted that you're at ${sighting.place_name}`
                : `${spotter?.nickname ?? "Someone"} spotted you at ${sighting.place_name}`}
            </div>
            <div className="text-[13px] font-bold text-muted">{timeAgo(sighting.created_at, now)}</div>
          </>
        ) : (
          <div className="mt-2.5 text-[15px] font-extrabold">Someone in the family spotted you!</div>
        )}
      </div>

      <div className="min-h-6 flex-1" />
      {err && (
        <p role="alert" className="relative mb-2 w-full rounded-xl bg-white px-3 py-2 text-center text-[14px] font-bold text-red-dark">
          {err}
        </p>
      )}
      <div className="relative flex w-full flex-col gap-2.5">
        <Button
          color="gold"
          fullWidth
          disabled={busy}
          onClick={surrender}
          className="h-auto! min-h-[60px] py-2"
          icon={<Gift size={24} strokeWidth={2.2} aria-hidden />}
        >
          Surrender to {names}
        </Button>
        {sighting && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirming(true)}
            className="flex h-[52px] items-center justify-center rounded-[20px] border-[3px] border-white font-display text-[17px] font-extrabold"
          >
            {sighting.spotter_id === sighting.ninong_id ? "Remove my post" : "Not me! Remove this photo"}
          </button>
        )}
      </div>

      <Sheet open={confirming} onClose={() => setConfirming(false)} title="Remove this photo?">
        <p className="text-[15px] text-ink">
          Nobody in the family will see it anymore, and you can’t bring it back. Any Huli ka from this photo won’t count.
        </p>
        <div className="flex gap-2.5">
          <Button size="md" variant="outline" color="green" className="flex-1" onClick={() => setConfirming(false)}>
            Keep it
          </Button>
          <Button size="md" className="flex-1" disabled={busy} onClick={removePhoto}>
            Remove
          </Button>
        </div>
      </Sheet>
    </main>
  );
}
