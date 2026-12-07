"use client";

import { useState } from "react";
import { PasswordField } from "@/components/settings/PasswordField";
import { setMyPassword } from "@/components/settings/hostPassword";
import { Button } from "@/components/ui/Button";
import { CreamScreen } from "@/components/ui/Screen";
import { HOST_PASSWORD_MIN, passwordError, passwordOk } from "@/lib/hostLogin";

/**
 * After "Ask to join" (decided Dec 7): kids and other grown-ups may pick a password, so they can
 * come back on a new phone with the family code + their nickname + this password. Can be skipped
 * and set later on the profile. No design screen; follows the host password step.
 */
export function PasswordStep({ nickname, onDone }: { nickname: string; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!passwordOk(password) || busy) return;
    setBusy(true);
    setError(null);
    try {
      await setMyPassword(password, "player");
      onDone();
    } catch (e) {
      setError(passwordError(e));
      setBusy(false);
    }
  }

  return (
    <CreamScreen>
      <h1 className="mt-[46px] font-display text-[30px] leading-[1.05] font-extrabold text-red-dark">Pick a password</h1>
      <p className="mt-1.5 text-[15px] text-muted">
        Got a new phone later? Type your family code, <b className="text-ink">{nickname}</b> and this password, and
        you’re back in the game.
      </p>

      <form
        className="mt-6 flex flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <PasswordField
          label="Your password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hint={`At least ${HOST_PASSWORD_MIN} letters or numbers. Ask a grown-up to help you write it down. Your family never sees it.`}
        />
        {error && (
          <p className="mt-3 text-center text-[14px] font-bold text-red" role="alert">
            {error}
          </p>
        )}
        <div className="flex-1" />
        <Button type="submit" className="mt-6" fullWidth disabled={!passwordOk(password) || busy}>
          {busy ? "One moment..." : "Save my password"}
        </Button>
        <button
          type="button"
          onClick={onDone}
          disabled={busy}
          className="mt-2 min-h-11 text-[15px] font-extrabold text-green"
        >
          Skip for now
        </button>
      </form>
    </CreamScreen>
  );
}
