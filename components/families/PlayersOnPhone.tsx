"use client";

import { Lock, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { PasswordField } from "@/components/settings/PasswordField";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import type { Buddy } from "@/lib/avatar";
import { cleanCode, type MyFamily } from "@/lib/families";
import { canSwitchTo, loadPlayers, otherPlayers, type Player } from "@/lib/players";
import { createClient } from "@/lib/supabase/client";
import {
  addNewPlayer,
  forgetPlayer,
  PlayerError,
  playerError,
  rememberCurrentPlayer,
  switchPlayer,
  type CurrentPlayer,
} from "@/lib/supabase/players";

type Mode = { kind: "idle" } | { kind: "password"; player: Player } | { kind: "add" } | { kind: "remove"; player: Player };

/**
 * "Who's playing?" at the top of the family switcher (spec §3b). Kids often play on a parent's
 * phone: each player keeps their own account, and the phone remembers who else plays here.
 * Switching into a host asks for the host password.
 */
export function PlayersOnPhone({
  userId,
  families,
  currentFid,
  me,
}: {
  userId: string;
  families: MyFamily[];
  currentFid: string | null;
  me: CurrentPlayer & { buddy?: Buddy | null };
}) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [mode, setMode] = useState<Mode>({ kind: "idle" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Remember (or refresh) the player who is on now, then show everyone else on this phone.
  useEffect(() => {
    let live = true;
    rememberCurrentPlayer(me)
      .catch(() => {})
      .finally(() => live && setPlayers(loadPlayers()));
    return () => {
      live = false;
    };
  }, [me]);

  const meSaved = players.find((p) => p.id === userId);
  const others = otherPlayers(players, userId).filter(canSwitchTo);

  async function run(task: () => Promise<string>) {
    setBusy(true);
    setError(null);
    try {
      const next = await task();
      // Hard reload: every screen and cached list must belong to the new player. Replace, so
      // Back can't bring up the last player's page.
      window.location.replace(next);
    } catch (e) {
      setBusy(false);
      setPlayers(loadPlayers());
      setError(playerError(e));
      if (e instanceof PlayerError && e.code === "PLAYER_GONE") setMode({ kind: "idle" });
    }
  }

  const switchTo = (p: Player, password?: string) =>
    run(async () => {
      await switchPlayer(me, p.id, password);
      return "/";
    });

  /** Reads the family code as the player who is on now (the new player can't see it yet). */
  const addTo = (code: string) =>
    run(async () => {
      await addNewPlayer(me);
      return `/join/${code}`;
    });

  async function addToFamily(fid: string) {
    setError(null);
    const { data, error: e } = await createClient().from("families").select("invite_code").eq("id", fid).single();
    if (e || !data) return setError(playerError(e));
    await addTo(data.invite_code);
  }

  return (
    <section aria-label="Players on this phone" className="flex flex-col gap-2.5 rounded-[20px] bg-paper p-3">
      <div className="flex items-center gap-3">
        <Avatar name={me.name} buddy={meSaved?.buddy ?? me.buddy ?? null} santaHat={meSaved?.santaHat ?? false} size={44} />
        <div className="min-w-0 flex-1">
          <div className="text-[12px] font-extrabold tracking-[0.05em] text-muted uppercase">Playing as</div>
          <div className="truncate font-display text-[19px] leading-[1.1] font-extrabold text-ink">{me.name}</div>
        </div>
      </div>

      {others.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Others on this phone">
          {others.map((p) => (
            <li key={p.id} className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => (p.hostLogin ? setMode({ kind: "password", player: p }) : switchTo(p))}
                className="flex min-h-12 flex-1 items-center gap-3 rounded-2xl border-2 border-line bg-white px-3 py-1.5 text-left disabled:opacity-60"
              >
                <Avatar name={p.name} buddy={p.buddy} santaHat={p.santaHat} size={36} frame="plain" />
                <span className="min-w-0 flex-1 truncate text-[16px] font-extrabold text-ink">Switch to {p.name}</span>
                {p.hostLogin && <Lock size={16} strokeWidth={2.6} aria-label="Needs the host password" className="text-muted" />}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setMode({ kind: "remove", player: p })}
                aria-label={`Take ${p.name} off this phone`}
                className="flex h-11 w-11 flex-none items-center justify-center rounded-full text-muted"
              >
                <X size={18} strokeWidth={2.6} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {mode.kind === "password" && (
        <HostPassword
          key={mode.player.id}
          player={mode.player}
          busy={busy}
          onCancel={() => setMode({ kind: "idle" })}
          onSubmit={(pw) => switchTo(mode.player, pw)}
        />
      )}

      {mode.kind === "remove" && (
        <div className="flex flex-col gap-2 rounded-2xl bg-white p-3" role="group" aria-label={`Take ${mode.player.name} off this phone?`}>
          <p className="text-[14px] font-semibold text-ink">
            Take <b>{mode.player.name}</b> off this phone? Their catches stay in the game.{" "}
            {mode.player.hostLogin
              ? "They can come back with the host password."
              : `${mode.player.name} would need to join again here, and the host says yes again.`}
          </p>
          <div className="flex gap-2">
            <Button
              size="md"
              color="red"
              className="flex-1"
              onClick={() => {
                forgetPlayer(mode.player.id);
                setPlayers(loadPlayers());
                setMode({ kind: "idle" });
              }}
            >
              Take off
            </Button>
            <Button size="md" color="green" variant="outline" className="flex-1" onClick={() => setMode({ kind: "idle" })}>
              Keep
            </Button>
          </div>
        </div>
      )}

      {mode.kind === "add" ? (
        <AddSomeone
          families={families.filter((f) => f.status === "approved")}
          currentFid={currentFid}
          busy={busy}
          onFamily={addToFamily}
          onCode={addTo}
          onCancel={() => setMode({ kind: "idle" })}
        />
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setError(null);
            setMode({ kind: "add" });
          }}
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-green text-[16px] font-extrabold text-green"
        >
          <UserPlus size={18} strokeWidth={2.6} aria-hidden />
          Add someone on this phone
        </button>
      )}

      {error && (
        <p className="text-center text-[14px] font-bold text-red" role="alert">
          {error}
          {error === playerError(new PlayerError("NEEDS_HOST_PASSWORD")) && (
            <>
              {" "}
              <Link href={currentFid ? `/me?from=${currentFid}` : "/me"} className="underline">
                Set it here
              </Link>
            </>
          )}
        </p>
      )}
      {busy && (
        <p className="text-center text-[14px] font-bold text-muted" role="status">
          One moment...
        </p>
      )}
    </section>
  );
}

function HostPassword({
  player,
  busy,
  onCancel,
  onSubmit,
}: {
  player: Player;
  busy: boolean;
  onCancel: () => void;
  onSubmit: (pw: string) => void;
}) {
  const [pw, setPw] = useState("");
  return (
    <form
      className="flex flex-col gap-2 rounded-2xl bg-white p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (pw) onSubmit(pw);
      }}
    >
      <PasswordField label={`Host password for ${player.name}`} value={pw} onChange={setPw} autoComplete="current-password" />
      <div className="flex gap-2">
        <Button type="submit" size="md" color="green" className="flex-1" disabled={!pw || busy}>
          Switch
        </Button>
        <Button type="button" size="md" color="green" variant="outline" className="flex-1" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function AddSomeone({
  families,
  currentFid,
  busy,
  onFamily,
  onCode,
  onCancel,
}: {
  families: MyFamily[];
  currentFid: string | null;
  busy: boolean;
  onFamily: (fid: string) => void;
  onCode: (code: string) => void;
  onCancel: () => void;
}) {
  const codeId = useId();
  const [code, setCode] = useState("");
  const clean = cleanCode(code);
  const sorted = [...families].sort((a, b) => Number(b.family_id === currentFid) - Number(a.family_id === currentFid));

  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-white p-3">
      <p className="text-[14px] font-semibold text-ink">
        A kid without a phone? They get their own name and picture here. The host says yes first.
      </p>
      {sorted.map((f) => (
        <Button key={f.family_id} size="md" color="green" fullWidth disabled={busy} onClick={() => onFamily(f.family_id)}>
          Join {f.family_name}
        </Button>
      ))}
      <form
        className="flex flex-col gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          if (clean.length === 6) onCode(clean);
        }}
      >
        <label htmlFor={codeId} className="text-[14px] font-extrabold text-green">
          {sorted.length ? "Or another family’s code" : "Type the family code"}
        </label>
        <div className="flex gap-2">
          <input
            id={codeId}
            value={clean}
            onChange={(e) => setCode(e.target.value)}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={6}
            placeholder="PAROL7"
            className="h-[54px] min-w-0 flex-1 rounded-2xl border-2 border-line bg-white px-4 font-display text-[22px] font-extrabold tracking-[0.14em] text-red uppercase placeholder:text-muted/40 focus:border-green"
          />
          <Button type="submit" size="md" color="green" disabled={clean.length !== 6 || busy}>
            Go
          </Button>
        </div>
      </form>
      <Button size="md" color="green" variant="outline" fullWidth onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}
