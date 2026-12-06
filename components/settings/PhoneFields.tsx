"use client";

import { useId } from "react";

const input =
  "h-[52px] min-w-0 flex-1 rounded-2xl border-2 border-line bg-white px-4 text-[18px] font-bold text-ink placeholder:font-semibold placeholder:text-muted/50 focus:border-green focus:outline-none";

/** "+63 | 917 123 4567" mobile number box. */
export function PhoneField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[14px] font-extrabold text-ink">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <span className="flex h-[52px] items-center rounded-2xl bg-paper px-3 text-[17px] font-extrabold text-muted" aria-hidden>
          +63
        </span>
        <input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="917 123 4567"
          maxLength={16}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={input}
        />
      </div>
    </div>
  );
}

/** 6-digit code from the text message. */
export function CodeField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[14px] font-extrabold text-ink">
        The 6-number code from the text
      </label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="123456"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        className={`${input} text-center font-display text-[24px] tracking-[0.3em]`}
      />
    </div>
  );
}

/** Friendly words for phone sign-in errors. No technical words on screen. */
export function phoneError(e: unknown): string {
  const msg = typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e ?? "");
  if (/already been registered|already registered|phone_exists/i.test(msg)) return "That number is already used by another player.";
  if (/signups not allowed|user not found/i.test(msg)) return "We don’t know that number yet. Did you add it in your profile before?";
  if (/expired|invalid|token/i.test(msg)) return "That code didn’t work. Check the text and try again.";
  if (/rate|too many|seconds/i.test(msg)) return "Wait a little, then ask for a new code.";
  if (/fetch|network/i.test(msg)) return "No internet right now. Try again in a moment!";
  return "Oops, something went wrong. Please try again!";
}
