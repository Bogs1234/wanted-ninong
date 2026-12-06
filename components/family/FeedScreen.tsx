"use client";

/* eslint-disable @next/next/no-img-element -- short-lived signed URLs */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Flag, MapPin } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Lights } from "@/components/ui/Lights";
import { LoadingScreen } from "@/components/ui/Screen";
import { Sheet } from "@/components/ui/Sheet";
import { timeAgo } from "@/lib/dates";
import { friendlyError } from "@/lib/errors";
import { countToday, REPORT_REASONS, shortName, tallyReactions, type ReactionKind, type ReactionTally } from "@/lib/sightings";
import { isRecent } from "@/lib/status";
import { createClient } from "@/lib/supabase/client";
import { FamilyNav } from "./FamilyNav";
import { useMembership } from "./MemberGate";
import { spottableNinongs } from "./ReportScreen";
import {
  avatarOf,
  reactionsKey,
  useLinks,
  useMembers,
  useReactions,
  useSightingPhotos,
  useSightings,
  type Member,
  type ReactionRow,
  type Sighting,
} from "./useFamilyData";
import { useNow } from "./useNow";

/** B3 Sightings feed (design/screens/Feed.dc.html). Live via the family channel in MemberGate. */
export function FeedScreen() {
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const sightings = useSightings(fid);
  const now = useNow();
  const qc = useQueryClient();
  const params = useSearchParams();
  const [filter, setFilter] = useState<string | null>(params.get("ninong"));
  const [reporting, setReporting] = useState<Sighting | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const byId = new Map((members.data ?? []).map((m) => [m.user_id, m]));
  // Only posts about people who are still here.
  const all = (sightings.data ?? []).filter((s) => byId.has(s.ninong_id));
  const shown = filter ? all.filter((s) => s.ninong_id === filter) : all;
  const photos = useSightingPhotos(
    fid,
    shown.map((s) => s.photo_path),
  );
  const ids = shown.map((s) => s.id);
  const reactions = useReactions(fid, ids);
  const tally = tallyReactions(reactions.data ?? [], userId);

  const react = useMutation({
    mutationFn: async ({ sid, kind, on }: { sid: string; kind: ReactionKind; on: boolean }) => {
      const supabase = createClient();
      const { error } = on
        ? await supabase.from("reactions").insert({ sighting_id: sid, user_id: userId, kind })
        : await supabase.from("reactions").delete().match({ sighting_id: sid, user_id: userId, kind });
      if (error && error.code !== "23505") throw error; // already there = fine
    },
    onMutate: async ({ sid, kind, on }) => {
      const key = reactionsKey(fid, ids);
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<ReactionRow[]>(key);
      qc.setQueryData<ReactionRow[]>(key, (rows = []) =>
        on
          ? [...rows, { sighting_id: sid, user_id: userId, kind }]
          : rows.filter((r) => !(r.sighting_id === sid && r.user_id === userId && r.kind === kind)),
      );
      return { prev, key };
    },
    onError: (e, _v, ctx) => {
      if (ctx) qc.setQueryData(ctx.key, ctx.prev);
      setToast(friendlyError(e));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: reactionsKey(fid, ids) }),
  });

  if (members.isPending || links.isPending || sightings.isPending) return <LoadingScreen />;

  const chips = spottableNinongs(members.data ?? [], links.data ?? [], "");
  const today = countToday(all, now);

  function showToast(t: string) {
    setToast(t);
    setTimeout(() => setToast(null), 2500);
  }

  const chip = (on: boolean) =>
    `min-h-[38px] shrink-0 rounded-full px-4 text-[14px] font-extrabold ${
      on ? "bg-ink text-white" : "border-2 border-line bg-white text-ink"
    }`;

  return (
    <main className="relative flex min-h-dvh flex-1 flex-col">
      <Lights on="cream" />
      <header className="flex flex-col gap-3 px-5 pt-[38px] pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-[28px] leading-tight font-extrabold text-red-dark">Sightings</h1>
          {today > 0 && (
            <span className="flex items-center gap-1.5 rounded-full bg-mint px-3 py-1.5 text-[13px] font-extrabold text-green">
              <span aria-hidden className="h-2 w-2 rounded-full bg-green" />
              {today} new today
            </span>
          )}
        </div>
        {chips.length > 1 && (
          <div
            role="group"
            aria-label="Show sightings of"
            className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]"
          >
            <button type="button" aria-pressed={!filter} onClick={() => setFilter(null)} className={chip(!filter)}>
              All
            </button>
            {chips.map((n) => (
              <button
                key={n.user_id}
                type="button"
                aria-pressed={filter === n.user_id}
                aria-label={n.nickname}
                onClick={() => setFilter(n.user_id)}
                className={chip(filter === n.user_id)}
              >
                {shortName(n.nickname)}
              </button>
            ))}
          </div>
        )}
      </header>

      <div className="flex flex-1 flex-col gap-3 px-5 pt-1 pb-6">
        {shown.length === 0 ? (
          <div className="rounded-[22px] border-2 border-line bg-white px-4 py-6 text-center">
            <div className="font-display text-[20px] font-extrabold">No sightings yet</div>
            <p className="mt-1 text-[15px] text-muted">
              {filter ? "Nobody has spotted him yet." : "Nobody has spotted a ninong yet."} Be the first!
            </p>
            <Button
              href={`/f/${fid}/report${filter ? `?ninong=${filter}` : ""}`}
              size="md"
              className="mt-4"
              icon={<Camera size={20} strokeWidth={2.4} aria-hidden />}
            >
              Snap a sighting
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col gap-3" aria-live="polite">
            {shown.map((s) => (
              <li key={s.id}>
                <Post
                  s={s}
                  spotter={byId.get(s.spotter_id)}
                  ninong={byId.get(s.ninong_id)!}
                  photoUrl={s.photo_path ? (photos.data?.get(s.photo_path) ?? null) : null}
                  tally={tally.get(s.id)}
                  now={now}
                  mine={s.spotter_id === userId}
                  onReact={(kind, on) => react.mutate({ sid: s.id, kind, on })}
                  onReport={() => setReporting(s)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <FamilyNav active={`/f/${fid}/sightings`} />

      <ReportSheet
        sighting={reporting}
        hostName={me.host_nickname ?? "The host"}
        onClose={() => setReporting(null)}
        onDone={(msg) => {
          setReporting(null);
          showToast(msg);
        }}
      />

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-24 z-40 mx-auto w-fit max-w-[440px] rounded-2xl bg-ink px-4 py-3 text-center text-[14px] font-bold text-white"
        >
          {toast}
        </div>
      )}
    </main>
  );
}

function Post({
  s,
  spotter,
  ninong,
  photoUrl,
  tally,
  now,
  mine,
  onReact,
  onReport,
}: {
  s: Sighting;
  spotter: Member | undefined;
  ninong: Member;
  photoUrl: string | null;
  tally: ReactionTally | undefined;
  now: Date;
  mine: boolean;
  onReact: (kind: ReactionKind, on: boolean) => void;
  onReport: () => void;
}) {
  const spotterName = spotter?.nickname ?? "Someone";
  const hasPhoto = !!s.photo_path;
  const huli = tally?.huli ?? 0;
  const haha = tally?.haha ?? 0;
  const myHuli = tally?.mine.has("huli") ?? false;
  const myHaha = tally?.mine.has("haha") ?? false;
  const pill = "min-h-9 rounded-full px-3 text-[13px] font-extrabold active:translate-y-px";

  return (
    <article
      aria-label={`${spotterName} spotted ${ninong.nickname}`}
      className="rounded-[22px] border-2 border-line bg-white p-3"
    >
      <div className="flex items-center gap-2.5">
        <Avatar {...(spotter ? avatarOf(spotter) : { name: "?" })} santaHat={false} size={40} frame="plain" />
        <div className="min-w-0 flex-1">
          <div className="text-[15px] leading-snug font-extrabold">
            {spotterName} spotted <span className="text-red">{ninong.nickname}</span>
          </div>
          <div className="flex items-start gap-1 text-[12px] font-bold text-muted">
            <MapPin size={13} strokeWidth={2.6} aria-hidden className="mt-[2px] flex-none" />
            <span>
              {s.place_name} · {timeAgo(s.created_at, now)}
            </span>
          </div>
        </div>
        {!mine && (
          <button
            type="button"
            aria-label="Report this post to the host"
            onClick={onReport}
            className="-mt-1 -mr-1 flex h-11 w-11 flex-none items-center justify-center self-start rounded-full text-muted"
          >
            <Flag size={18} strokeWidth={2.2} aria-hidden />
          </button>
        )}
      </div>

      {hasPhoto && (
        <div className="relative mt-2.5 h-[200px] overflow-hidden rounded-2xl bg-mint">
          {photoUrl && (
            <img src={photoUrl} alt={`Photo of ${ninong.nickname} at ${s.place_name}`} className="h-full w-full object-cover" />
          )}
          {isRecent(s.created_at, now) && (
            <span className="absolute top-2.5 left-2.5 rounded-lg bg-red px-2 py-[3px] text-[11px] font-extrabold tracking-[0.08em] text-white">
              SPOTTED
            </span>
          )}
        </div>
      )}

      {s.note && <p className="mx-0.5 mt-2.5 text-[15px] font-semibold break-words">{s.note}</p>}

      {hasPhoto && (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            aria-pressed={myHuli}
            aria-label={`Huli ka! ${huli}`}
            onClick={() => onReact("huli", !myHuli)}
            className={`${pill} bg-wanted-bg text-wanted-fg ${myHuli ? "ring-2 ring-red-dark ring-inset" : ""}`}
          >
            Huli ka! · {huli}
          </button>
          <button
            type="button"
            aria-pressed={myHaha}
            aria-label={`Haha ${haha}`}
            onClick={() => onReact("haha", !myHaha)}
            className={`${pill} bg-spotted-bg text-spotted-fg ${myHaha ? "ring-2 ring-spotted-fg ring-inset" : ""}`}
          >
            Haha · {haha}
          </button>
        </div>
      )}
    </article>
  );
}

function ReportSheet({
  sighting,
  hostName,
  onClose,
  onDone,
}: {
  sighting: Sighting | null;
  hostName: string;
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const { userId } = useMembership();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send(reason: string) {
    if (!sighting) return;
    setBusy(true);
    setErr(null);
    const { error } = await createClient()
      .from("reports")
      .insert({ sighting_id: sighting.id, reporter_id: userId, reason });
    setBusy(false);
    // 23505: you already reported this one. That's fine.
    if (error && error.code !== "23505") return setErr(friendlyError(error));
    onDone(`Thanks! ${hostName} will take a look.`);
  }

  return (
    <Sheet open={!!sighting} onClose={onClose} title="Tell the host">
      <p className="text-[15px] text-muted">
        Something wrong with this post? {hostName} will check it. What’s wrong?
      </p>
      <div className="flex flex-col gap-2">
        {REPORT_REASONS.map((r) => (
          <button
            key={r}
            type="button"
            disabled={busy}
            onClick={() => send(r)}
            className="flex min-h-[52px] items-center rounded-2xl border-2 border-line bg-white px-4 text-left text-[16px] font-extrabold disabled:opacity-50"
          >
            {r}
          </button>
        ))}
      </div>
      {err && (
        <p role="alert" className="text-center text-[14px] font-bold text-red">
          {err}
        </p>
      )}
    </Sheet>
  );
}
