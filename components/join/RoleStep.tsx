"use client";

import { useId } from "react";
import { Button } from "@/components/ui/Button";
import { CreamScreen, BackButton } from "@/components/ui/Screen";
import { Check } from "lucide-react";
import { NICKNAME_MAX, ROLES, ROLE_INFO, toggleRole, type Role } from "@/lib/roles";

/**
 * A2 "Who are you?": roles + nickname. Matches design/screens/Role.dc.html.
 * Pick every role that fits (an Inaanak stays alone, see toggleRole).
 */
export function RoleStep({
  roles,
  nickname,
  onRoles,
  onNickname,
  onNext,
  onBack,
  subtitle = "Pick all that fit so we know how you’ll play.",
  title = "Who are you?",
  locked = [],
  rolesNote = "Grown-ups can pick more than one. An Inaanak plays as just an Inaanak.",
  nextLabel = "Next",
  nextHint = "Next, add your picture",
  busy = false,
  error = null,
}: {
  roles: Role[];
  nickname: string;
  onRoles: (r: Role[]) => void;
  onNickname: (n: string) => void;
  onNext: () => void;
  onBack?: () => void;
  subtitle?: string;
  title?: string;
  /** Roles that can't be tapped here (shown, but greyed out). */
  locked?: Role[];
  rolesNote?: string;
  nextLabel?: string;
  nextHint?: string | null;
  busy?: boolean;
  error?: string | null;
}) {
  const nickId = useId();
  const ready = roles.length > 0 && nickname.trim().length > 0 && !busy;

  return (
    <CreamScreen>
      <div className="mt-[46px] flex items-center gap-2.5">
        {onBack && <BackButton onClick={onBack} />}
        <h1 className="font-display text-[34px] leading-[1.05] font-extrabold text-red-dark">{title}</h1>
      </div>
      <p className="mt-1 text-[15px] text-muted">{subtitle}</p>

      <div className="mt-4 flex flex-col gap-2.5" role="group" aria-label="Your role">
        {ROLES.map((r) => {
          const info = ROLE_INFO[r];
          const on = roles.includes(r);
          const off = locked.includes(r);
          return (
            <button
              key={r}
              type="button"
              aria-pressed={on}
              disabled={off}
              onClick={() => onRoles(toggleRole(roles, r))}
              className={`flex items-center gap-3.5 rounded-[20px] border-[3px] px-3.5 py-3 text-left ${
                on ? "border-red bg-white" : "border-line bg-[#FFFBF3]"
              } ${off ? "opacity-45" : ""}`}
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
              <span
                aria-hidden
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[3px] ${
                  on ? "border-red bg-red text-white" : "border-line bg-white"
                }`}
              >
                {on && <Check size={16} strokeWidth={3.2} />}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-[12px] text-muted">{rolesNote}</p>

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
        placeholder={
          roles.includes("ninong")
            ? "Ninong Jun"
            : roles.includes("relative")
              ? "Tita Lorna"
              : roles.includes("friend")
                ? "Ate Joy"
                : "Mika"
        }
        onKeyDown={(e) => e.key === "Enter" && ready && onNext()}
        className="mt-1.5 h-[52px] rounded-2xl border-2 border-line bg-white px-4 text-[17px] font-bold text-ink placeholder:font-semibold placeholder:text-muted/60 focus:border-green"
      />
      <p className="mt-1.5 text-[12px] text-muted">Just a nickname is fine. Your family will see it.</p>

      <div className="flex-1" />
      {error && (
        <p className="mt-4 text-center text-[14px] font-bold text-red" role="alert">
          {error}
        </p>
      )}
      <Button className="mt-6" fullWidth onClick={onNext} disabled={!ready}>
        {nextLabel}
      </Button>
      {nextHint && <p className="mt-2.5 text-center text-[13px] font-bold text-muted">{nextHint}</p>}
    </CreamScreen>
  );
}
