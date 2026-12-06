"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";

/** Password box with a show/hide button. `autoComplete` lets the phone offer to save it. */
export function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: "new-password" | "current-password";
  hint?: string;
}) {
  const id = useId();
  const hintId = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[14px] font-extrabold text-ink">
        {label}
      </label>
      <div className="relative flex">
        <input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={72}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? hintId : undefined}
          className="h-[52px] min-w-0 flex-1 rounded-2xl border-2 border-line bg-white pr-14 pl-4 text-[18px] font-bold text-ink focus:border-green"
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-muted"
        >
          {shown ? <EyeOff size={20} strokeWidth={2.4} aria-hidden /> : <Eye size={20} strokeWidth={2.4} aria-hidden />}
        </button>
      </div>
      {hint && (
        <p id={hintId} className="text-[12px] font-semibold text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
