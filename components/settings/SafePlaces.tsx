"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, House, LocateFixed, MapPinned, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { friendlyError } from "@/lib/errors";
import {
  isSpot,
  locationMessage,
  readLocation,
  SAFE_PLACE_LABEL_MAX,
  SAFE_PLACE_MAX,
  safePlaceKind,
} from "@/lib/location";
import { createClient } from "@/lib/supabase/client";

type Place = { id: string; label: string; radius_m: number };
const placesKey = ["my-safe-places"] as const;
const PRESETS = ["My home", "My office"];

function PlaceIcon({ label }: { label: string }) {
  const kind = safePlaceKind(label);
  const Icon = kind === "home" ? House : kind === "office" ? Briefcase : MapPinned;
  return <Icon size={20} strokeWidth={2.4} aria-hidden className="flex-none" />;
}

/**
 * D3 "Safe places" card (design/screens/NinongSettings.dc.html). Only names are ever read back:
 * the database keeps the spot (rounded to about 100 m) write-only, even for the owner.
 */
export function SafePlaces({ enabled }: { enabled: boolean }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [toRemove, setToRemove] = useState<Place | null>(null);

  const places = useQuery({
    queryKey: placesKey,
    enabled,
    queryFn: async (): Promise<Place[]> => {
      const { data, error } = await createClient().from("safe_places").select("id, label, radius_m").order("label");
      if (error) throw error;
      return data;
    },
  });

  const remove = useMutation({
    mutationFn: async (p: Place) => {
      const { error } = await createClient().rpc("remove_safe_place", { pid: p.id });
      if (error) throw error;
    },
    onSuccess: (_d, p) => {
      qc.setQueryData<Place[]>(placesKey, (old) => old?.filter((x) => x.id !== p.id));
      setToRemove(null);
      toast.show(`${p.label} is no longer a safe place.`);
    },
  });

  const list = places.data ?? [];
  const full = list.length >= SAFE_PLACE_MAX;

  return (
    <section className="flex flex-col gap-2.5 rounded-[20px] border-2 border-line bg-white px-4 py-3.5" aria-labelledby="safe-places">
      <div>
        <h2 id="safe-places" className="font-display text-[19px] leading-[1.1] font-extrabold">
          Safe places
        </h2>
        <p className="text-[13px] font-semibold text-muted">Nobody can post you from these places.</p>
      </div>

      {places.isPending && enabled && <Skeleton className="h-11 rounded-[14px]" />}
      {places.isError && (
        <p className="text-[14px] font-bold text-muted">
          We couldn’t load your safe places.{" "}
          <button type="button" onClick={() => places.refetch()} className="min-h-11 font-extrabold text-green underline">
            Try again
          </button>
        </p>
      )}

      {list.length > 0 && (
        <ul className="flex flex-col gap-2">
          {list.map((p) => (
            <li key={p.id} className="flex min-h-11 items-center gap-2.5 rounded-[14px] bg-mint py-1 pr-1 pl-3 text-caught-fg">
              <PlaceIcon label={p.label} />
              <span className="min-w-0 flex-1 truncate text-[15px] font-extrabold">{p.label}</span>
              <button
                type="button"
                aria-label={`Remove ${p.label}`}
                onClick={() => setToRemove(p)}
                className="flex h-11 w-11 flex-none items-center justify-center rounded-full text-caught-fg"
              >
                <Trash2 size={18} strokeWidth={2.4} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!full ? (
        <button
          type="button"
          disabled={!enabled}
          onClick={() => setAdding(true)}
          className="h-11 rounded-[14px] border-2 border-dashed border-green bg-white text-[15px] font-extrabold text-green disabled:opacity-50"
        >
          + Add a safe place
        </button>
      ) : (
        <p className="text-[13px] font-bold text-muted">That’s 3, the most you can have. Remove one to add another.</p>
      )}
      <p className="text-[12px] font-bold text-muted">
        We never show where they are, not even to you. Only you see their names.
      </p>

      <AddSheet open={adding} onClose={() => setAdding(false)} />

      <Sheet open={!!toRemove} onClose={() => setToRemove(null)} title="Remove this safe place?">
        {toRemove && (
          <>
            <p className="text-[15px] text-muted">
              Family can post you at <b className="text-ink">{toRemove.label}</b> again. You can add it back anytime.
            </p>
            {remove.isError && (
              <p role="alert" className="text-center text-[14px] font-bold text-red">
                {friendlyError(remove.error)}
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
    </section>
  );
}

function AddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const nameId = useId();
  const [label, setLabel] = useState(PRESETS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setError(null);
    setBusy(false);
    onClose();
  }

  async function save() {
    const name = label.trim();
    if (!name) return setError("Give this place a name first, like “My home”.");
    setBusy(true);
    setError(null);
    const spot = await readLocation();
    if (!isSpot(spot)) {
      setBusy(false);
      return setError(locationMessage(spot));
    }
    const { error } = await createClient().rpc("add_safe_place", { place_label: name, at_lat: spot.lat, at_lng: spot.lng });
    setBusy(false);
    if (error) return setError(friendlyError(error));
    await qc.invalidateQueries({ queryKey: placesKey });
    toast.show(`${name} is now a safe place.`);
    setLabel(PRESETS[0]);
    close();
  }

  return (
    <Sheet open={open} onClose={close} title="Add a safe place">
      <p className="text-[15px] text-muted">
        Go to the place first, like your home or office. Then tap the button. Nobody can post you within about
        300 meters of it.
      </p>
      <div className="flex gap-2" role="group" aria-label="Quick names">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={label === p}
            onClick={() => setLabel(p)}
            className={`min-h-11 flex-1 rounded-full text-[15px] font-extrabold ${
              label === p ? "bg-green text-white" : "border-2 border-line bg-white text-ink"
            }`}
          >
            {p}
          </button>
        ))}
      </div>
      <label htmlFor={nameId} className="text-[14px] font-extrabold">
        Name of this place
      </label>
      <input
        id={nameId}
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        maxLength={SAFE_PLACE_LABEL_MAX}
        autoComplete="off"
        className="-mt-1.5 h-[52px] rounded-2xl border-2 border-line bg-white px-4 text-[17px] font-bold text-ink focus:border-green"
      />
      {error && (
        <p role="alert" className="rounded-xl bg-wanted-bg px-3 py-2 text-center text-[14px] font-bold text-red-dark">
          {error}
        </p>
      )}
      <Button fullWidth color="green" onClick={save} disabled={busy} icon={<LocateFixed size={22} strokeWidth={2.4} aria-hidden />}>
        {busy ? "Finding you..." : "Use my current location"}
      </Button>
      <p className="text-center text-[12px] font-bold text-muted">Your phone shares the spot once. We never show it.</p>
    </Sheet>
  );
}
