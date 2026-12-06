"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CodeField, PhoneField, phoneError } from "@/components/settings/PhoneFields";
import { Button } from "@/components/ui/Button";
import { BackButton, CreamScreen } from "@/components/ui/Screen";
import { maskPhone, phPhone } from "@/lib/families";
import { createClient } from "@/lib/supabase/client";

/**
 * "I've played before" on a new phone: phone number -> SMS code -> all families come back.
 * Never makes a new account (shouldCreateUser: false): a mistyped number just gets a kind message.
 * Kids have no phone number; the host lets them back in from the family link.
 */
export function RestoreFlow() {
  const router = useRouter();
  const qc = useQueryClient();
  const [raw, setRaw] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const number = phPhone(raw);

  async function send() {
    if (!number) return;
    setBusy(true);
    setError(null);
    const { error: e } = await createClient().auth.signInWithOtp({
      phone: `+${number}`,
      options: { shouldCreateUser: false },
    });
    setBusy(false);
    if (e) return setError(phoneError(e));
    setCode("");
    setSent(true);
  }

  async function verify() {
    if (!number || code.length !== 6) return;
    setBusy(true);
    setError(null);
    const { error: e } = await createClient().auth.verifyOtp({ phone: `+${number}`, token: code, type: "sms" });
    if (e) {
      setBusy(false);
      return setError(phoneError(e));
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
        Played on another phone? Use the number you added in your profile, and all your families come back.
      </p>

      {!sent ? (
        <form
          className="mt-5 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <PhoneField label="Your mobile number" value={raw} onChange={setRaw} />
          <Button type="submit" color="green" fullWidth disabled={!number || busy}>
            {busy ? "One moment..." : "Text me a code"}
          </Button>
        </form>
      ) : (
        <form
          className="mt-5 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
        >
          <p className="text-[15px] font-bold text-muted">We sent a code to {number ? maskPhone(number) : "your phone"}.</p>
          <CodeField value={code} onChange={setCode} />
          <Button type="submit" color="green" fullWidth disabled={code.length !== 6 || busy}>
            {busy ? "One moment..." : "Bring my families back"}
          </Button>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="min-h-11 text-[15px] font-extrabold text-green"
          >
            Use a different number
          </button>
        </form>
      )}

      {error && (
        <p className="mt-3 text-center text-[14px] font-bold text-red" role="alert">
          {error}
        </p>
      )}

      <div className="flex-1" />
      <div className="mt-8 rounded-[18px] bg-paper px-4 py-3 text-[14px] font-semibold text-muted">
        <b className="text-ink">For kids:</b> just open your family’s link again. Your host will let you back in.
      </div>
    </CreamScreen>
  );
}
