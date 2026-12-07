"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { PasswordField } from "@/components/settings/PasswordField";
import { Button } from "@/components/ui/Button";
import { BackButton, CreamScreen } from "@/components/ui/Screen";
import { cleanCode } from "@/lib/families";
import { passwordError } from "@/lib/hostLogin";
import { createClient } from "@/lib/supabase/client";

/**
 * "I've played before" on a new phone. Never makes a new account.
 * Hosts: family code + host password (name left empty) -> host_sign_in_name (migration 0008).
 * Kids and other grown-ups with a password (Dec 7): family code + nickname + password ->
 * player_sign_in_names (0013). Without a password: open the family link again; the host lets them in.
 */
export function RestoreFlow() {
  const router = useRouter();
  const qc = useQueryClient();
  const codeId = useId();
  const nickId = useId();
  const [code, setCode] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clean = cleanCode(code);

  async function signIn() {
    if (clean.length !== 6 || !password) return;
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      const nick = nickname.trim();
      let logins: string[];
      if (nick) {
        const { data, error: e } = await supabase.rpc("player_sign_in_names", { code: clean, nick });
        if (e) throw e;
        logins = data ?? [];
      } else {
        const { data, error: e } = await supabase.rpc("host_sign_in_name", { code: clean });
        if (e) throw e;
        logins = data ? [data] : [];
      }
      if (!logins.length) throw new Error("NOT_FOUND");
      // Nicknames aren't unique: try each player with that name until the password fits.
      let last: unknown = null;
      for (const email of logins) {
        const { error: e2 } = await supabase.auth.signInWithPassword({ email, password });
        if (!e2) {
          last = null;
          break;
        }
        last = e2;
      }
      if (last) throw last;
    } catch (e) {
      setBusy(false);
      return setError(passwordError(e));
    }
    // Everything cached so far belonged to this phone's old (anonymous) sign-in.
    qc.clear();
    router.replace("/");
  }

  return (
    <CreamScreen>
      <div className="mt-[46px] flex items-center gap-2.5">
        <BackButton href="/" />
        <h1 className="font-display text-[30px] leading-[1.05] font-extrabold text-red-dark">Welcome back!</h1>
      </div>
      <p className="mt-1.5 text-[15px] text-muted">
        Type your family code, your name in the family and your password, and you’re back in the game.
      </p>

      <form
        className="mt-5 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          signIn();
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor={codeId} className="text-[14px] font-extrabold text-ink">
            Family code
          </label>
          <input
            id={codeId}
            value={code}
            onChange={(e) => setCode(cleanCode(e.target.value))}
            autoComplete="username"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            maxLength={6}
            placeholder="PAROL7"
            className="h-[54px] rounded-2xl border-2 border-line bg-white px-4 font-display text-[24px] font-extrabold tracking-[0.14em] text-red uppercase placeholder:text-muted/40 focus:border-green"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={nickId} className="text-[14px] font-extrabold text-ink">
            Your name in the family
          </label>
          <input
            id={nickId}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            autoComplete="nickname"
            autoCapitalize="words"
            autoCorrect="off"
            spellCheck={false}
            maxLength={30}
            placeholder="Mika"
            className="h-[52px] rounded-2xl border-2 border-line bg-white px-4 text-[17px] font-bold text-ink placeholder:font-semibold placeholder:text-muted/60 focus:border-green"
          />
          <p className="text-[12px] text-muted">Hosts can leave this empty.</p>
        </div>
        <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        <Button type="submit" color="green" fullWidth disabled={clean.length !== 6 || !password || busy}>
          {busy ? "One moment..." : "Bring my families back"}
        </Button>
      </form>

      {error && (
        <p className="mt-3 text-center text-[14px] font-bold text-red" role="alert">
          {error}
        </p>
      )}

      <div className="flex-1" />
      <div className="mt-8 rounded-[18px] bg-paper px-4 py-3 text-[14px] font-semibold text-muted">
        <b className="text-ink">No password?</b> Just open your family’s link again. Your host will let you back in.
      </div>
    </CreamScreen>
  );
}
