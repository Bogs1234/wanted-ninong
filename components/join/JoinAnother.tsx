"use client";

import { Shield } from "lucide-react";
import { useId, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { GreenScreen } from "@/components/ui/Screen";
import { friendlyError } from "@/lib/errors";
import type { MyFamily } from "@/lib/families";
import type { PictureChoice } from "@/lib/picture";
import { NICKNAME_MAX, ROLE_INFO, ROLES, rolesLabel, toggleRole, type Role } from "@/lib/roles";
import { createClient } from "@/lib/supabase/client";
import type { CurrentPlayer } from "@/lib/supabase/players";
import { SomeoneNewButton } from "./SomeoneNew";

const JOIN_AS: Record<Role, string> = {
  ninong: "Join as their Ninong",
  inaanak: "Join as their Inaanak",
  relative: "Join as a Relative",
  friend: "Join as a Friend",
};

const joinLabel = (roles: Role[]) =>
  roles.length === 1 ? JOIN_AS[roles[0]] : roles.length ? `Join as ${rolesLabel(roles)}` : "Pick how you’ll play";

/**
 * E1 "Invited by another family" (design/screens/JoinAnother.dc.html).
 * Already playing somewhere else: no nickname or picture steps. Pick the role here; the
 * nickname starts as the one you use in your other family and can be changed. The picture
 * is not touched (one picture everywhere). Then join_family -> waiting for the host.
 */
export function JoinAnother({
  code,
  family,
  known,
  picture,
  onJoined,
  me,
}: {
  me: CurrentPlayer;
  code: string;
  family: { family_id: string; name: string; host_nickname: string | null };
  known: MyFamily;
  picture: { choice: PictureChoice; photoUrl: string | null } | null;
  onJoined: (fid: string) => void;
}) {
  const nickId = useId();
  const [roles, setRoles] = useState<Role[]>(known.roles);
  const [nickname, setNickname] = useState(known.nickname);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready = roles.length > 0 && nickname.trim().length > 0 && !busy;

  async function join() {
    setBusy(true);
    setError(null);
    const { data: fid, error: e } = await createClient().rpc("join_family", {
      code,
      my_nickname: nickname.trim(),
      my_roles: roles,
    });
    if (e || !fid) {
      setError(friendlyError(e));
      setBusy(false);
      return;
    }
    onJoined(fid);
  }

  const c = picture?.choice;
  return (
    <GreenScreen className="items-stretch">
      <div className="relative mt-[60px] text-[14px] font-extrabold tracking-[0.08em] text-mint">A NEW FAMILY INVITE</div>
      <h1 className="relative mt-1 font-display text-[38px] leading-[1.02] font-extrabold">{family.name} wants you too!</h1>
      <p className="relative mt-2 text-[15px] font-semibold text-[#E6F5EC]">
        {family.host_nickname ? `${family.host_nickname} invited you` : "You’re invited"} to their Wanted: Ninong game.
      </p>

      <div className="relative mt-[18px] flex items-center gap-3 rounded-[22px] bg-cream px-4 py-3.5 text-ink">
        <Avatar
          name={known.nickname}
          photoUrl={c?.kind === "photo" ? picture?.photoUrl : null}
          buddy={c?.kind === "buddy" ? c.buddy : null}
          santaHat={c?.santaHat ?? false}
          size={56}
          frame="plain"
        />
        <div className="min-w-0 flex-1">
          <div className="font-display text-[19px] leading-[1.1] font-extrabold">We know you!</div>
          <div className="text-[14px] leading-[1.35] font-semibold text-muted">
            You’re already {known.nickname} in the {known.family_name}.
          </div>
        </div>
      </div>

      <div className="relative mt-3 rounded-[22px] bg-cream px-4 py-3.5 text-ink">
        <div className="text-[12px] font-extrabold tracking-[0.05em] text-muted uppercase">
          In the {family.name}, you’re
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Your roles in this family">
          {ROLES.map((r) => {
            const on = roles.includes(r);
            return (
              <button
                key={r}
                type="button"
                aria-pressed={on}
                onClick={() => setRoles(toggleRole(roles, r))}
                className={`flex min-h-11 items-center gap-2 rounded-2xl border-[3px] px-2 py-2 ${
                  on ? "border-red bg-white" : "border-line bg-[#FFFBF3]"
                }`}
              >
                <span
                  aria-hidden
                  className={`flex h-8 w-8 items-center justify-center rounded-xl font-display text-[16px] font-extrabold text-white ${ROLE_INFO[r].tile}`}
                >
                  {ROLE_INFO[r].mark}
                </span>
                <span className="font-display text-[16px] leading-none font-extrabold">{ROLE_INFO[r].label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[13px] text-muted">
          {roles.length === 1 ? ROLE_INFO[roles[0]].desc : "Grown-ups can pick more than one. An Inaanak plays as just an Inaanak."}
        </p>

        <label htmlFor={nickId} className="mt-3 block font-display text-[16px] font-extrabold">
          Your name in this family
        </label>
        <input
          id={nickId}
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={NICKNAME_MAX}
          autoComplete="off"
          autoCapitalize="words"
          className="mt-1 h-12 w-full rounded-2xl border-2 border-line bg-white px-4 text-[17px] font-bold text-ink focus:border-green"
        />

        {roles.includes("ninong") && (
          <div className="mt-3 flex items-center gap-2 text-[13px] font-bold text-green">
            <Shield size={16} strokeWidth={2.6} aria-hidden />
            Your hiding rules come with you.
          </div>
        )}
      </div>

      <div className="min-h-6 flex-1" />
      {error && (
        <p className="relative mb-2 rounded-xl bg-white/95 px-3 py-2 text-center text-[14px] font-bold text-red" role="alert">
          {error}
        </p>
      )}
      <Button className="relative" fullWidth onClick={join} disabled={!ready}>
        {busy ? "One moment..." : joinLabel(roles)}
      </Button>
      <p className="relative mt-3 text-center text-[13px] font-bold text-mint">
        {family.host_nickname ?? "The host"} says yes first. Your picture stays the same.
      </p>
      <SomeoneNewButton me={me} className="mt-1" />
    </GreenScreen>
  );
}
