"use client";

/* eslint-disable @next/next/no-img-element -- short-lived signed URLs */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ImageOff } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useMyFamilies } from "@/components/families/useMyFamilies";
import { keys, useSightingPhotos } from "@/components/family/useFamilyData";
import { Button } from "@/components/ui/Button";
import { Lights } from "@/components/ui/Lights";
import { LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { timeAgo } from "@/lib/dates";
import { friendlyError } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import { useNow } from "@/components/family/useNow";
import { SafePlaces } from "./SafePlaces";
import { useBackHref } from "./useBackHref";

type MyPhoto = {
  id: string;
  family_id: string;
  place_name: string;
  photo_path: string | null;
  created_at: string;
  families: { name: string } | null;
};

const offDutyKey = ["my-off-duty"] as const;
const photosKey = ["photos-of-me"] as const;

/** D3 "My hiding rules" (design/screens/NinongSettings.dc.html). Per person, so it works in every family. */
export function HidingRules() {
  const qc = useQueryClient();
  const back = useBackHref();
  const fams = useMyFamilies();
  const uid = fams.data?.user?.id ?? null;
  const [toRemove, setToRemove] = useState<MyPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const now = useNow();

  const offDuty = useQuery({
    queryKey: offDutyKey,
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await createClient().from("ninong_settings").select("off_duty").maybeSingle();
      if (error) throw error;
      return data?.off_duty ?? false;
    },
  });

  // Sightings of me, visible, in my approved families only (RLS). Hidden ones are already removed.
  const photos = useQuery({
    queryKey: photosKey,
    enabled: !!uid,
    queryFn: async (): Promise<MyPhoto[]> => {
      const { data, error } = await createClient()
        .from("sightings")
        .select("id, family_id, place_name, photo_path, created_at, families(name)")
        .eq("ninong_id", uid!)
        .eq("hidden", false)
        .not("photo_path", "is", null)
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return data;
    },
  });
  const urls = useSightingPhotos("me", (photos.data ?? []).map((p) => p.photo_path));

  const toggle = useMutation({
    mutationFn: async (next: boolean) => {
      const { error } = await createClient().rpc("set_off_duty", { is_off: next });
      if (error) throw error;
    },
    onMutate: (next) => {
      setError(null);
      qc.setQueryData(offDutyKey, next);
    },
    onError: (e, next) => {
      qc.setQueryData(offDutyKey, !next);
      setError(friendlyError(e));
    },
  });

  const remove = useMutation({
    mutationFn: async (p: MyPhoto) => {
      const { error } = await createClient().rpc("hide_sighting", { sid: p.id });
      if (error) throw error;
    },
    onSuccess: (_d, p) => {
      qc.setQueryData<MyPhoto[]>(photosKey, (old) => old?.filter((x) => x.id !== p.id));
      qc.invalidateQueries({ queryKey: keys.sightings(p.family_id) });
      qc.invalidateQueries({ queryKey: keys.links(p.family_id) });
      setToRemove(null);
    },
    onError: (e) => setError(friendlyError(e)),
  });

  if (fams.isPending) return <LoadingScreen />;
  if (!uid)
    return (
      <MessageScreen
        title="No families yet"
        body="Open your family's invite link to start playing!"
        action={
          <Button fullWidth color="gold" href="/">
            Go to start
          </Button>
        }
      />
    );

  const approved = (fams.data?.families ?? []).filter((f) => f.status === "approved");
  const ninongSomewhere = approved.some((f) => f.role === "ninong");
  const isKid = (fams.data?.families ?? []).some((f) => f.role === "inaanak");
  const n = approved.length;
  const works = n === 0 ? "Works in every family you join" : n === 1 ? "Works in your family" : `Works in all ${n} of your families`;
  const off = offDuty.data ?? false;

  return (
    <main className="flex min-h-dvh flex-1 flex-col bg-cream">
      <header className="relative rounded-b-[28px] bg-gold-dark px-5 pb-5 text-white">
        <Lights on="gold" />
        <div className="flex items-center gap-3 pt-[46px]">
          <Link
            href={back.href}
            aria-label="Back"
            className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/20"
          >
            <ChevronLeft size={22} strokeWidth={2.4} aria-hidden />
          </Link>
          <div>
            <h1 className="font-display text-[26px] leading-[1.05] font-extrabold">My hiding rules</h1>
            <div className="text-[14px] font-bold text-paper">{works}</div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3.5 px-5 pt-4 pb-6">
        {!ninongSomewhere && (
          <p className="rounded-[18px] bg-paper px-4 py-3 text-[14px] font-bold text-muted">
            These are for ninongs. They start working when you join a family as a ninong.
          </p>
        )}

        <button
          type="button"
          role="switch"
          aria-checked={off}
          aria-label="Off duty muna"
          aria-describedby="off-duty-note"
          disabled={offDuty.isPending || toggle.isPending}
          onClick={() => toggle.mutate(!off)}
          className="flex items-center gap-3 rounded-[20px] border-2 border-line bg-white px-4 py-3.5 text-left"
        >
          <span className="flex-1">
            <span className="block font-display text-[19px] leading-[1.1] font-extrabold text-ink">Off duty muna</span>
            <span id="off-duty-note" className="block text-[13px] font-semibold text-muted">
              {off ? "You’re hidden. No one can post you right now." : "Take a break. Nobody can post you while it’s on."}
            </span>
          </span>
          <span
            aria-hidden
            className={`flex h-8 w-14 flex-none items-center rounded-full p-[3px] transition-colors ${
              off ? "justify-end bg-green" : "justify-start bg-toggle-off"
            }`}
          >
            <span className="h-[26px] w-[26px] rounded-full bg-white" />
          </span>
        </button>

        {/* Kids never share a location: no safe places card for anyone who is an inaanak. */}
        {!isKid && <SafePlaces enabled={ninongSomewhere} />}

        <section className="flex flex-col gap-2.5 rounded-[20px] border-2 border-line bg-white px-4 py-3.5" aria-labelledby="photos-of-me">
          <div>
            <h2 id="photos-of-me" className="font-display text-[19px] leading-[1.1] font-extrabold">
              Photos of me
            </h2>
            <p className="text-[13px] font-semibold text-muted">Don’t like one? Remove it anytime.</p>
          </div>

          {photos.isPending && (
            <div role="status" aria-label="Loading photos" className="grid grid-cols-3 gap-2.5">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="aspect-[4/3]" />
              ))}
            </div>
          )}
          {photos.isError && (
            <p className="rounded-xl bg-cream px-3 py-4 text-center text-[14px] font-bold text-muted">
              We couldn’t load your photos.{" "}
              <button type="button" onClick={() => photos.refetch()} className="min-h-11 font-extrabold text-green underline">
                Try again
              </button>
            </p>
          )}
          {photos.data?.length === 0 && (
            <p className="rounded-xl bg-cream px-3 py-4 text-center text-[14px] font-bold text-muted">
              No photos of you right now. Nice hiding!
            </p>
          )}
          {!!photos.data?.length && (
            <ul className="grid grid-cols-3 gap-2.5">
              {photos.data.map((p) => {
                const url = p.photo_path ? urls.data?.get(p.photo_path) : undefined;
                return (
                  <li key={p.id} className="flex min-w-0 flex-col gap-1.5">
                    <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-mint">
                      {url ? (
                        <img src={url} alt={`You at ${p.place_name}`} className="h-full w-full object-cover" />
                      ) : (
                        <ImageOff size={22} className="text-caught-fg/50" aria-hidden />
                      )}
                    </div>
                    <div className="min-w-0 text-[11px] leading-tight font-bold text-muted">
                      <div className="truncate">{p.place_name}</div>
                      <div className="truncate">{p.families?.name}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setToRemove(p);
                      }}
                      aria-label={`Remove the photo at ${p.place_name}`}
                      className="h-11 rounded-[10px] border-2 border-line bg-white text-[13px] font-extrabold text-red-dark"
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {error && !toRemove && (
          <p className="text-center text-[14px] font-bold text-red" role="alert">
            {error}
          </p>
        )}
      </div>

      <Sheet open={!!toRemove} onClose={() => setToRemove(null)} title="Remove this photo?">
        {toRemove && (
          <>
            <p className="text-[15px] text-muted">
              Nobody in {toRemove.families?.name ?? "the family"} will see the photo at{" "}
              <b className="text-ink">{toRemove.place_name}</b> ({timeAgo(toRemove.created_at, now)}) anymore. If a
              kid said “Huli ka!” from it, they go back to looking.
            </p>
            {error && (
              <p className="text-center text-[14px] font-bold text-red" role="alert">
                {error}
              </p>
            )}
            <Button fullWidth onClick={() => remove.mutate(toRemove)} disabled={remove.isPending}>
              {remove.isPending ? "One moment..." : "Yes, remove it"}
            </Button>
            <Button fullWidth variant="outline" color="green" size="md" onClick={() => setToRemove(null)}>
              Keep it
            </Button>
          </>
        )}
      </Sheet>
    </main>
  );
}
