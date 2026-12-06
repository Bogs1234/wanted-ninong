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
 * "I've played before" on a new phone. Hosts: family code + host password -> all their families
 * come back (host_sign_in_name, migration 0008). Never makes a new account.
 * Everyone else (kids and other grown-ups) opens the family link again; the host lets them back in.
 */
export function RestoreFlow() {
  const router = useRouter();
  const qc = useQueryClient();
  const codeId = useId();
  const [code, setCode] = useState("");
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
      const { data: login, error: e } = await supabase.rpc("host_sign_in_name", { code: clean });
      if (e) throw e;
      if (!login) throw new Error("NOT_FOUND");
      const { error: e2 } = await supabase.auth.signInWithPassword({ email: login, password });
      if (e2) throw e2;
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
        Hosts: type your family code and your host password, and all your families come back.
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
        <PasswordField label="Host password" value={password} onChange={setPassword} autoComplete="current-password" />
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
        <b className="text-ink">Not the host?</b> Just open your family’s link again. Your host will let you back in.
      </div>
    </CreamScreen>
  );
}
