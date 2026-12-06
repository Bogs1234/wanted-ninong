"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { maskPhone, phPhone } from "@/lib/families";
import { createClient } from "@/lib/supabase/client";
import { currentUser } from "@/lib/supabase/session";
import { CodeField, PhoneField, phoneError } from "./PhoneFields";

export const meUserKey = ["me-user"] as const;

type Step = "idle" | "number" | "code";

/**
 * "Keep your account safe": an adult adds a phone number for recovery (spec §3 "New phone").
 * Supabase Auth keeps the number (auth.users), never our tables, and only after the SMS code
 * proves the phone is theirs (sms.enable_confirmations). Never shown to the family.
 */
export function PhoneCard() {
  const qc = useQueryClient();
  const user = useQuery({ queryKey: meUserKey, queryFn: currentUser });
  const [step, setStep] = useState<Step>("idle");
  const [raw, setRaw] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const saved = user.data?.phone && user.data.phone_confirmed_at ? user.data.phone : null;
  const number = phPhone(raw);

  async function sendCode() {
    if (!number) return;
    setBusy(true);
    setError(null);
    const { data, error: e } = await createClient().auth.updateUser({ phone: `+${number}` });
    setBusy(false);
    if (e) return setError(phoneError(e));
    if (data.user?.phone === number) return done(); // project without SMS confirmations: saved already
    setCode("");
    setStep("code");
  }

  async function confirm() {
    if (!number || code.length !== 6) return;
    setBusy(true);
    setError(null);
    const { error: e } = await createClient().auth.verifyOtp({ phone: `+${number}`, token: code, type: "phone_change" });
    setBusy(false);
    if (e) return setError(phoneError(e));
    done();
  }

  function done() {
    setStep("idle");
    setRaw("");
    setCode("");
    setJustSaved(true);
    qc.invalidateQueries({ queryKey: meUserKey });
  }

  return (
    <section
      aria-labelledby="phone-title"
      className="mt-4 flex flex-col gap-2.5 rounded-[20px] border-2 border-line bg-white px-4 py-3.5"
    >
      <div className="flex items-start gap-2.5">
        <ShieldCheck size={22} strokeWidth={2.4} className="mt-0.5 shrink-0 text-green" aria-hidden />
        <div>
          <h2 id="phone-title" className="font-display text-[19px] leading-[1.1] font-extrabold">
            Keep your account safe
          </h2>
          <p className="text-[13px] font-semibold text-muted">
            {saved
              ? "If you get a new phone, tap “I’ve played before” and we’ll text you a code."
              : "Add your phone number. On a new phone, a text code brings all your families back."}
          </p>
        </div>
      </div>

      {saved && step === "idle" && (
        <div className="flex items-center gap-2 rounded-xl bg-mint px-3 py-2.5 text-[15px] font-extrabold text-caught-fg">
          <Check size={18} strokeWidth={3} aria-hidden />
          <span className="flex-1">{justSaved ? "Saved! " : ""}{maskPhone(saved)}</span>
          <button type="button" onClick={() => setStep("number")} className="min-h-11 px-2 text-[14px] text-green underline">
            Change
          </button>
        </div>
      )}

      {!saved && step === "idle" && (
        <Button variant="outline" color="green" size="md" fullWidth onClick={() => setStep("number")} disabled={user.isPending}>
          Add my phone number
        </Button>
      )}

      {step === "number" && (
        <form
          className="flex flex-col gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            sendCode();
          }}
        >
          <PhoneField label="Your mobile number" value={raw} onChange={setRaw} />
          <Button type="submit" color="green" size="md" fullWidth disabled={!number || busy}>
            {busy ? "One moment..." : "Text me a code"}
          </Button>
        </form>
      )}

      {step === "code" && (
        <form
          className="flex flex-col gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            confirm();
          }}
        >
          <p className="text-[14px] font-bold text-muted">We sent a code to {number ? maskPhone(number) : "your phone"}.</p>
          <CodeField value={code} onChange={setCode} />
          <Button type="submit" color="green" size="md" fullWidth disabled={code.length !== 6 || busy}>
            {busy ? "One moment..." : "Save my number"}
          </Button>
          <button type="button" onClick={() => setStep("number")} className="min-h-11 text-[14px] font-extrabold text-green">
            Use a different number
          </button>
        </form>
      )}

      {error && (
        <p className="text-center text-[14px] font-bold text-red" role="alert">
          {error}
        </p>
      )}
      <p className="text-[12px] font-semibold text-muted">Only for getting back in. Your family never sees it.</p>
    </section>
  );
}

/** Kids give no phone number (rule 5): the host lets them back in instead. */
export function KidRecoveryNote() {
  return (
    <section className="mt-4 rounded-[20px] bg-paper px-4 py-3.5">
      <h2 className="font-display text-[18px] leading-[1.1] font-extrabold">New phone?</h2>
      <p className="mt-1 text-[14px] font-semibold text-muted">
        Just open your family’s link again. Your host will let you back in.
      </p>
    </section>
  );
}
