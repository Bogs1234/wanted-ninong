"use client";

import { useId } from "react";
import { Button } from "@/components/ui/Button";
import { CreamScreen, BackButton } from "@/components/ui/Screen";
import { NICKNAME_MAX, ROLES, ROLE_INFO, type Role } from "@/lib/roles";

/** A2 "Who are you?": role + nickname. Matches design/screens/Role.dc.html. */
export function RoleStep({
  role,
  nickname,
  onRole,
  onNickname,
  onNext,
  onBack,
  subtitle = "Pick one so we know how you’ll play.",
}: {
  role: Role | null;
  nickname: string;
  onRole: (r: Role) => void;
  onNickname: (n: string) => void;
  onNext: () => void;
  onBack?: () => void;
  subtitle?: string;
}) {
  const nickId = useId();
  const ready = role !== null && nickname.trim().length > 0;

  return (
    <CreamScreen>
      <div className="mt-[46px] flex items-center gap-2.5">
        {onBack && <BackButton onClick={onBack} />}
        <h1 className="font-display text-[34px] leading-[1.05] font-extrabold text-red-dark">Who are you?</h1>
      </div>
      <p className="mt-1 text-[15px] text-muted">{subtitle}</p>

      <div className="mt-4 flex flex-col gap-2.5" role="group" aria-label="Your role">
        {ROLES.map((r) => {
          const info = ROLE_INFO[r];
          const on = role === r;
          return (
            <button
              key={r}
              type="button"
              aria-pressed={on}
              onClick={() => onRole(r)}
              className={`flex items-center gap-3.5 rounded-[20px] border-[3px] px-3.5 py-3 text-left ${
                on ? "border-red bg-white" : "border-line bg-[#FFFBF3]"
              }`}
            >
              <span
                aria-hidden
                className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl font-display text-[22px] font-extrabold text-white ${info.tile}`}
              >
                {info.mark}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[19px] leading-[1.15] font-extrabold text-ink">
                  {info.title}
                </span>
                <span className="block text-[13px] text-muted">{info.desc}</span>
              </span>
            </button>
          );
        })}
      </div>

      <label htmlFor={nickId} className="mt-[18px] font-display text-[17px] font-extrabold">
        What should we call you?
      </label>
      <input
        id={nickId}
        value={nickname}
        onChange={(e) => onNickname(e.target.value)}
        maxLength={NICKNAME_MAX}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="next"
        placeholder={role === "ninong" ? "Ninong Jun" : role === "relative" ? "Tita Lorna" : "Mika"}
        onKeyDown={(e) => e.key === "Enter" && ready && onNext()}
        className="mt-1.5 h-[52px] rounded-2xl border-2 border-line bg-white px-4 text-[17px] font-bold text-ink placeholder:font-semibold placeholder:text-muted/60 focus:border-green focus:outline-none"
      />
      <p className="mt-1.5 text-[12px] text-muted">Just a nickname is fine. Your family will see it.</p>

      <div className="flex-1" />
      <Button className="mt-6" fullWidth onClick={onNext} disabled={!ready}>
        Next
      </Button>
      <p className="mt-2.5 text-center text-[13px] font-bold text-muted">Next, add your picture</p>
    </CreamScreen>
  );
}
