"use client";

/* eslint-disable @next/next/no-img-element -- local object URL of the re-encoded photo */
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Lock, MapPin, Send, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Lights } from "@/components/ui/Lights";
import { LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { friendlyError } from "@/lib/errors";
import { isSpot, readLocation } from "@/lib/location";
import { imageErrorMessage, prepareSighting } from "@/lib/images";
import { cleanPlace, NOTE_MAX, PLACE_MAX, placeProblem, shortName, sightingPhotoPath } from "@/lib/sightings";
import { createClient } from "@/lib/supabase/client";
import { useMembership } from "./MemberGate";
import { avatarOf, keys, useLinks, useMembers, type Member } from "./useFamilyData";

function Star({ size = 16, fill = "#B26A00" }: { size?: number; fill?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 40 40" className="flex-none">
      <polygon points="20,3 24.5,14 36,14 27,21.5 30.5,34 20,26.5 9.5,34 13,21.5 4,14 15.5,14" fill={fill} />
    </svg>
  );
}

/** Ninongs who can be spotted here: approved, accepted by at least one approved inaanak, not me. */
export function spottableNinongs(members: Member[], links: { ninong_id: string; inaanak_id: string; status: string }[], me: string) {
  const ids = new Set(members.map((m) => m.user_id));
  return members.filter(
    (m) =>
      m.role === "ninong" &&
      m.user_id !== me &&
      links.some((l) => l.ninong_id === m.user_id && l.status === "accepted" && ids.has(l.inaanak_id)),
  );
}

/**
 * Chips on C2: the ninongs I can spot, plus myself first when I'm a ninong in the game here,
 * so I can post where I am on purpose ("Pa-huli", Dec 7).
 */
export function reportChoices(members: Member[], links: { ninong_id: string; inaanak_id: string; status: string }[], me: string) {
  const self = spottableNinongs(members, links, "").find((n) => n.user_id === me);
  const others = spottableNinongs(members, links, me);
  return self ? [self, ...others] : others;
}

/** C2 "Ninong spotted!" (design/screens/Report.dc.html). */
export function ReportScreen() {
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const params = useSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const photoId = useId();
  const placeId = useId();
  const noteId = useId();

  const [who, setWho] = useState<string | null>(params.get("ninong"));
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [place, setPlace] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Preview exactly what gets uploaded: the re-encoded JPEG, never the original file.
  useEffect(() => {
    if (!photo) return;
    const url = URL.createObjectURL(photo);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing to an external object URL
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  if (members.isPending || links.isPending) return <LoadingScreen />;

  const ninongs = reportChoices(members.data ?? [], links.data ?? [], userId);
  if (ninongs.length === 0)
    return (
      <MessageScreen
        title="No ninongs to spot yet"
        body="Once a ninong accepts the challenge, you can snap him here."
        action={
          <Button fullWidth color="gold" href={`/f/${fid}`}>
            Back home
          </Button>
        }
      />
    );

  const chosen = ninongs.find((n) => n.user_id === who) ?? null;
  // Posting myself: no safe-place check and no location read (it's my own choice where I say I am).
  const self = chosen?.user_id === userId;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow the same file again
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      setPhoto(await prepareSighting(file)); // max 1280px JPEG; drops EXIF/GPS
    } catch (err) {
      setError(imageErrorMessage(err));
    } finally {
      setProcessing(false);
    }
  }

  async function send() {
    if (!chosen) return setError("Who did you see? Tap his picture first.");
    if (!photo) return setError(self ? "Snap a photo first." : "Snap a photo of Ninong first.");
    const problem = placeProblem(place);
    if (problem) return setError(problem);

    setBusy(true);
    setError(null);
    const supabase = createClient();
    try {
      // Safe places: grown-up spotters share their spot once, right now, for the check only.
      // It is never stored. Kids are never asked. If the phone says no, the post still goes.
      const spot = me.role === "inaanak" || self ? null : await readLocation(8000);
      const at = spot && isSpot(spot) ? { spotter_lat: spot.lat, spotter_lng: spot.lng } : {};
      const { data: sid, error: postErr } = await supabase.rpc("post_sighting", {
        fid,
        ninong: chosen.user_id,
        place: cleanPlace(place),
        note_text: note.trim() || undefined,
        ...at,
      });
      if (postErr) throw postErr;
      if (!sid) throw new Error("SAFE_PLACE"); // inside one of his safe places: nothing was posted

      const path = sightingPhotoPath(fid, sid);
      const up = await supabase.storage.from("sightings").upload(path, photo, { contentType: "image/jpeg", upsert: false });
      const linked = up.error ? null : await supabase.rpc("set_sighting_photo", { sid, path });
      const check = linked && !linked.error ? await supabase.from("sightings").select("photo_path").eq("id", sid).single() : null;
      if (!check?.data?.photo_path) {
        // No photo, no post: don't tell the kids "spotted" without a picture.
        await supabase.from("sightings").delete().eq("id", sid);
        throw up.error ?? linked?.error ?? new Error("photo upload failed");
      }

      await qc.invalidateQueries({ queryKey: keys.sightings(fid) });
      router.replace(`/f/${fid}/report/sent?s=${sid}`);
    } catch (e) {
      const msg = String((e as { message?: unknown })?.message ?? e);
      setError(
        msg.includes("OFF_DUTY")
          ? self
            ? "You're off duty muna. Turn it off in Hiding rules first."
            : `${chosen.nickname} is off duty muna. Let him rest and try again later!`
          : msg.includes("SAFE_PLACE")
            ? `This is one of ${chosen.nickname}’s safe places. Let him rest!`
            : msg.includes("SLOW_DOWN")
            ? "Whoa, that's a lot of sightings! Take a break and try again in a bit."
            : friendlyError(e),
      );
      setBusy(false);
    }
  }

  const sectionTitle = "mb-2 block font-display text-[17px] font-extrabold";

  return (
    <main className="relative flex min-h-dvh flex-1 flex-col bg-cream">
      <Lights on="cream" />
      <div className="flex items-center justify-between px-4 pt-[38px] pb-1">
        <Link
          href={`/f/${fid}`}
          aria-label="Close"
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-line bg-white"
        >
          <X size={20} strokeWidth={2.6} aria-hidden />
        </Link>
        <h1 className="font-display text-[22px] font-extrabold text-red-dark">{self ? "Pa-huli!" : "Ninong spotted!"}</h1>
        <div className="w-11" />
      </div>

      <div className="flex flex-1 flex-col gap-3.5 px-5 pt-2">
        <section>
          <h2 className={sectionTitle}>1. Who did you see?</h2>
          <div className="grid grid-cols-4 gap-2.5" role="group" aria-label="Who did you see?">
            {ninongs.map((n) => {
              const on = n.user_id === who;
              return (
                <button
                  key={n.user_id}
                  type="button"
                  aria-pressed={on}
                  aria-label={n.user_id === userId ? "Me" : n.nickname}
                  onClick={() => {
                    setWho(n.user_id);
                    setError(null);
                  }}
                  className={`flex min-w-0 flex-col items-center gap-1 rounded-[18px] border-[3px] pt-2 pb-1.5 ${
                    on ? "border-red bg-wanted-bg" : "border-line bg-white"
                  }`}
                >
                  <Avatar {...avatarOf(n)} santaHat={false} size={44} frame="plain" />
                  <span className="w-full truncate px-1 text-center text-[12px] font-extrabold">
                    {n.user_id === userId ? "Me" : shortName(n.nickname)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className={sectionTitle}>2. Snap a photo</h2>
          <label
            htmlFor={photoId}
            className={`relative flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[20px] border-[3px] border-dashed border-red bg-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ink ${
              preview ? "h-[200px]" : "h-[124px]"
            }`}
          >
            {preview ? (
              <>
                <img src={preview} alt={self ? "Your photo" : "Your photo of Ninong"} className="absolute inset-0 h-full w-full object-cover" />
                <span className="absolute right-2 bottom-2 flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[13px] font-extrabold text-red">
                  <Camera size={16} strokeWidth={2.4} aria-hidden />
                  Change photo
                </span>
              </>
            ) : (
              <>
                <span className="flex h-[60px] w-[60px] items-center justify-center rounded-full bg-red text-white">
                  <Camera size={30} strokeWidth={2.2} aria-hidden />
                </span>
                <span className="text-[15px] font-extrabold">Tap to take a photo</span>
                <span className="text-[12px] font-bold text-muted">or choose from gallery</span>
              </>
            )}
            {processing && (
              <span role="status" className="absolute inset-0 flex items-center justify-center bg-white/80 font-extrabold text-green">
                One moment...
              </span>
            )}
            {/* No `capture`: the phone offers camera or gallery. The file is re-encoded before upload. */}
            <input id={photoId} type="file" accept="image/*" className="sr-only" onChange={onFile} disabled={busy} />
          </label>
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-spotted-bg px-3 py-2 text-[13px] font-bold text-spotted-fg">
            <Star />
            {self ? "Only you in the photo, please. No strangers!" : "Only Ninong in the photo, please. No strangers!"}
          </div>
        </section>

        <section>
          <label htmlFor={placeId} className={sectionTitle}>
            {self ? "3. Where are you?" : "3. Where did you see him?"}
          </label>
          <div className="flex h-[52px] items-center gap-2.5 rounded-2xl border-2 border-green bg-white px-3.5 focus-within:outline-3 focus-within:outline-ink">
            <MapPin size={20} strokeWidth={2.4} className="flex-none text-green" aria-hidden />
            <input
              id={placeId}
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              maxLength={PLACE_MAX}
              autoComplete="off"
              enterKeyHint="next"
              placeholder="SM North EDSA, Quezon City"
              aria-describedby={`${placeId}-hint`}
              className="min-w-0 flex-1 bg-transparent text-[16px] font-bold outline-none placeholder:font-semibold placeholder:text-muted/70 focus-visible:outline-none"
            />
          </div>
          <p id={`${placeId}-hint`} className="mt-1.5 text-[12px] font-bold text-muted">
            We only show the place name, never a map pin.
          </p>
        </section>

        <section>
          <label htmlFor={noteId} className={sectionTitle}>
            {self ? "4. A clue for your inaanaks" : "4. What is he doing?"}{" "}
            <span className="font-body text-[13px] font-bold text-muted">(optional)</span>
          </label>
          <textarea
            id={noteId}
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={NOTE_MAX}
            placeholder={self ? "Near the Christmas tree. Hanapin n'yo ako!" : "Hiding behind the ref again!"}
            className="w-full resize-none rounded-2xl border-2 border-line bg-white px-3.5 py-2.5 text-[15px] font-semibold placeholder:text-muted/70"
          />
          {note.length > NOTE_MAX - 40 && (
            <p className="mt-1 text-right text-[12px] font-bold text-muted">
              {note.length}/{NOTE_MAX}
            </p>
          )}
        </section>
      </div>

      <div className="sticky bottom-0 flex flex-col gap-2 bg-cream px-5 pt-3 pb-[calc(26px+env(safe-area-inset-bottom))]">
        {error && (
          <p role="alert" className="rounded-xl bg-wanted-bg px-3 py-2 text-center text-[14px] font-bold text-red-dark">
            {error}
          </p>
        )}
        <div className="flex items-center justify-center gap-1.5 text-[12px] font-bold text-green">
          <Lock size={14} strokeWidth={2.6} aria-hidden />
          Only {me.family_name} can see this
        </div>
        {me.role !== "inaanak" && !self && (
          <p className="text-center text-[12px] font-bold text-muted">
            We check your location once when you send, to respect Ninong’s safe places. It’s never saved.
          </p>
        )}
        <Button fullWidth onClick={send} disabled={busy || processing} icon={<Send size={22} strokeWidth={2.4} aria-hidden />}>
          {busy ? "Sending..." : self ? "Tell my inaanaks!" : "Send Sighting!"}
        </Button>
      </div>
    </main>
  );
}
