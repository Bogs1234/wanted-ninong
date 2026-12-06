"use client";

import { UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { GreenScreen } from "@/components/ui/Screen";
import { Parol } from "@/components/ui/icons";
import { addNewPlayer, PlayerError, playerError, type CurrentPlayer } from "@/lib/supabase/players";

/**
 * "Someone new on this phone" (spec §3b): parks the player who is on now and opens the same
 * invite as a fresh player, so a kid can join from a link on a parent's phone.
 */
export function SomeoneNewButton({ me, className = "" }: { me: CurrentPlayer; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      await addNewPlayer(me);
      // Hard reload: the invite opens again for the new player.
      window.location.reload();
    } catch (e) {
      setBusy(false);
      setError(playerError(e));
    }
  }

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="flex min-h-11 items-center justify-center gap-2 px-3 text-[15px] font-extrabold text-mint underline-offset-4 hover:underline disabled:opacity-60"
      >
        <UserPlus size={18} strokeWidth={2.6} aria-hidden />
        {busy ? "One moment..." : `Not ${me.name}? Someone new on this phone`}
      </button>
      {error && (
        <p className="mt-1 rounded-xl bg-white/95 px-3 py-2 text-center text-[14px] font-bold text-red" role="alert">
          {error}
          {error === playerError(new PlayerError("NEEDS_HOST_PASSWORD")) && (
            <>
              {" "}
              <Link href="/me" className="underline">
                Set it here
              </Link>
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** A1 on a phone that already plays in this family: is it you, or someone new? */
export function WhoIsThis({
  name,
  familyName,
  me,
  onMe,
}: {
  name: string;
  familyName: string;
  me: CurrentPlayer;
  onMe: () => void;
}) {
  return (
    <GreenScreen>
      <Parol width={120} className="relative mt-[70px]" />
      <div className="relative mt-[18px] text-[14px] font-extrabold tracking-[0.08em] text-mint">THIS PHONE PLAYS IN</div>
      <h1 className="relative mt-1 text-center font-display text-[38px] leading-[1.05] font-extrabold">{familyName}</h1>
      <p className="relative mt-2.5 text-center text-[16px] leading-[1.45] text-[#E6F5EC]">
        Playing as <b className="font-extrabold text-white">{name}</b>. Is that you?
      </p>
      <div className="flex-1" />
      <Button className="relative mt-8" fullWidth onClick={onMe}>
        That’s me
      </Button>
      <SomeoneNewButton me={me} className="mt-3" />
    </GreenScreen>
  );
}
