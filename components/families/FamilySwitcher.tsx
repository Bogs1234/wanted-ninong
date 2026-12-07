"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Plus, Star, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { friendlyError } from "@/lib/errors";
import { cleanCode, lastFamily, newsBadges, roleLine, type MyFamily } from "@/lib/families";
import { PlayersOnPhone } from "./PlayersOnPhone";
import { myFamiliesKey, useMyFamilies } from "./useMyFamilies";

const TILES = ["bg-red", "bg-green", "bg-gold-dark"];

/** The bottom sheet (E2), over whatever page opened it. */
export function FamilySwitcherSheet({
  open,
  onClose,
  currentFid,
}: {
  open: boolean;
  onClose: () => void;
  currentFid: string | null;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Your families">
      {open && <FamilyList currentFid={currentFid} onClose={onClose} />}
    </Sheet>
  );
}

/** Header button "Santos–Reyes Clan ⌄" that opens the switcher sheet. */
export function FamilySwitchButton({
  fid,
  name,
  className,
  iconSize = 14,
}: {
  fid: string;
  name: string;
  className: string;
  iconSize?: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`${name}. Switch family`}
        className={className}
      >
        <span className="truncate">{name}</span>
        <ChevronDown size={iconSize} strokeWidth={3} aria-hidden className="shrink-0" />
      </button>
      <FamilySwitcherSheet open={open} onClose={() => setOpen(false)} currentFid={fid} />
    </>
  );
}

/** List of my families with news badges, "Join another family with a code", Open button. */
export function FamilyList({ currentFid, onClose }: { currentFid: string | null; onClose: () => void }) {
  const router = useRouter();
  const qc = useQueryClient();
  const q = useMyFamilies();
  const [picked, setPicked] = useState<string | null>(currentFid);

  // Fresh counts each time the sheet opens.
  useEffect(() => {
    qc.invalidateQueries({ queryKey: myFamiliesKey });
  }, [qc]);

  const families = useMemo(() => q.data?.families ?? [], [q.data]);
  const chosen = families.find((f) => f.family_id === picked) ?? families.find((f) => f.family_id === currentFid);

  // Who is playing now on this phone: their name here, else in the family opened last.
  const me = useMemo(() => {
    const here =
      families.find((f) => f.family_id === currentFid) ??
      families.find((f) => f.family_id === lastFamily()) ??
      families[0];
    return { name: here?.nickname ?? "New player", isHost: families.some((f) => f.is_host) };
  }, [families, currentFid]);

  // Close and navigate in one transition: the sheet stays up ("Opening...") until the other
  // family is ready, then both change together, so the old home never shows bare in between.
  const [opening, startOpening] = useTransition();
  function open(f: MyFamily) {
    startOpening(() => {
      onClose();
      router.push(`/f/${f.family_id}`);
    });
  }

  return (
    <>
      <p className="-mt-1.5 text-[14px] font-semibold text-muted">Each family has its own game. Photos never mix.</p>

      {q.data?.user && <PlayersOnPhone userId={q.data.user.id} families={families} currentFid={currentFid} me={me} />}

      {q.isPending && (
        <p className="py-6 text-center font-bold text-muted" role="status">
          One moment...
        </p>
      )}
      {q.isError && (
        <p className="py-4 text-center font-bold text-red" role="alert">
          {friendlyError(q.error)}
        </p>
      )}

      {families.length > 0 && (
        <ul className="stagger flex flex-col gap-3" aria-label="Your families">
          {families.map((f, i) => {
            const on = f.family_id === chosen?.family_id;
            const badges = newsBadges(f);
            return (
              <li key={f.family_id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked(f.family_id)}
                  className={`flex w-full items-center gap-3 rounded-[20px] border-[3px] bg-white px-3.5 py-3 text-left ${
                    on ? "border-red" : "border-line"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl ${TILES[i % TILES.length]}`}
                  >
                    <svg width="28" height="28" viewBox="0 0 40 40">
                      <polygon
                        points="20,3 24.5,14 36,14 27,21.5 30.5,34 20,26.5 9.5,34 13,21.5 4,14 15.5,14"
                        fill="#FFFFFF"
                      />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[18px] leading-[1.1] font-extrabold text-ink">
                      {f.family_name}
                    </span>
                    <span className="block text-[13px] font-bold text-muted">{roleLine(f)}</span>
                  </span>
                  {badges.length > 0 && (
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      {badges.map((b) => (
                        <span key={b} className="rounded-full bg-red px-[9px] py-[3px] text-[12px] font-extrabold text-white">
                          {b}
                        </span>
                      ))}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <JoinWithCode onGo={onClose} />

      {me.isHost && (
        <Link
          href={currentFid ? `/new?from=${currentFid}` : "/new"}
          onClick={onClose}
          className="flex h-[52px] items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-gold-dark text-[16px] font-extrabold text-gold-dark"
        >
          <Star size={18} strokeWidth={2.8} aria-hidden />
          Host another family game
        </Link>
      )}

      <Link
        href={currentFid ? `/me?from=${currentFid}` : "/me"}
        onClick={onClose}
        className="flex min-h-11 items-center justify-center gap-2 text-[15px] font-extrabold text-green"
      >
        <UserRound size={18} strokeWidth={2.6} aria-hidden />
        My picture and account
      </Link>

      {chosen && (
        <Button fullWidth disabled={opening} onClick={() => open(chosen)}>
          {opening ? "Opening..." : `Open ${chosen.family_name}`}
        </Button>
      )}
    </>
  );
}

/** Dashed "Join another family with a code" -> code box -> /join/CODE (E1 there). */
function JoinWithCode({ onGo }: { onGo: () => void }) {
  const router = useRouter();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const clean = cleanCode(code);

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-[52px] items-center justify-center gap-2 rounded-[18px] border-2 border-dashed border-green text-[16px] font-extrabold text-green"
      >
        <Plus size={18} strokeWidth={2.8} aria-hidden />
        Join another family with a code
      </button>
    );

  return (
    <form
      className="flex flex-col gap-1.5 rounded-[18px] border-2 border-dashed border-green p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (clean.length !== 6) return;
        onGo();
        router.push(`/join/${clean}`);
      }}
    >
      <label htmlFor={inputId} className="text-[15px] font-extrabold text-green">
        Type the family code
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          autoFocus
          value={clean}
          onChange={(e) => setCode(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={6}
          placeholder="PAROL7"
          className="h-[54px] min-w-0 flex-1 rounded-2xl border-2 border-line bg-white px-4 font-display text-[22px] font-extrabold tracking-[0.14em] text-red uppercase placeholder:text-muted/40 focus:border-green"
        />
        <Button type="submit" size="md" color="green" disabled={clean.length !== 6}>
          Go
        </Button>
      </div>
    </form>
  );
}
