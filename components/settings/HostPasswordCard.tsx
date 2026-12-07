"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, KeyRound } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { hasAnyPassword, hasHostPassword, HOST_PASSWORD_MIN, passwordError, passwordOk } from "@/lib/hostLogin";
import { currentUser } from "@/lib/supabase/session";
import { meUserKey, setMyPassword, type PasswordKind } from "./hostPassword";
import { PasswordField } from "./PasswordField";

const COPY = {
  host: {
    title: "Host password",
    body: "On a new phone, tap “I’ve played before” and type your family code and this password. All your families come back.",
    set: "Set my host password",
    field: "Your host password",
  },
  player: {
    title: "Your password",
    body: "On a new phone, tap “I’ve played before” and type your family code, your name in the family and this password.",
    set: "Pick a password",
    field: "Your password",
  },
} as const;

/**
 * Set or change the password (spec §3 "New phone"). Hosts: family code + this password brings all
 * their families back. Kids and other grown-ups (Dec 7): family code + nickname + this password.
 * Never shown to the family.
 */
export function PasswordCard({ kind }: { kind: PasswordKind }) {
  const qc = useQueryClient();
  const user = useQuery({ queryKey: meUserKey, queryFn: currentUser });
  const [editing, setEditing] = useState(false);
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const has = kind === "host" ? hasHostPassword(user.data) : hasAnyPassword(user.data);
  const copy = COPY[kind];

  async function save() {
    if (!passwordOk(pw)) return;
    setBusy(true);
    setError(null);
    try {
      await setMyPassword(pw, kind);
      setEditing(false);
      setPw("");
      setJustSaved(true);
      await qc.invalidateQueries({ queryKey: meUserKey });
    } catch (e) {
      setError(passwordError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="pw-title"
      className="mt-4 flex flex-col gap-2.5 rounded-[20px] border-2 border-line bg-white px-4 py-3.5"
    >
      <div className="flex items-start gap-2.5">
        <KeyRound size={22} strokeWidth={2.4} className="mt-0.5 shrink-0 text-green" aria-hidden />
        <div>
          <h2 id="pw-title" className="font-display text-[19px] leading-[1.1] font-extrabold">
            {copy.title}
          </h2>
          <p className="text-[13px] font-semibold text-muted">{copy.body}</p>
        </div>
      </div>

      {has && !editing && (
        <div className="flex items-center gap-2 rounded-xl bg-mint px-3 py-2.5 text-[15px] font-extrabold text-caught-fg">
          <Check size={18} strokeWidth={3} aria-hidden />
          <span className="flex-1">{justSaved ? "Saved!" : "Your password is set"}</span>
          <button type="button" onClick={() => setEditing(true)} className="min-h-11 px-2 text-[14px] text-green underline">
            Change
          </button>
        </div>
      )}

      {!has && !editing && (
        <Button variant="outline" color="green" size="md" fullWidth onClick={() => setEditing(true)} disabled={user.isPending}>
          {copy.set}
        </Button>
      )}

      {editing && (
        <form
          className="flex flex-col gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <PasswordField
            label={has ? "New password" : copy.field}
            value={pw}
            onChange={setPw}
            autoComplete="new-password"
            hint={`At least ${HOST_PASSWORD_MIN} letters or numbers. Write it down somewhere safe.`}
          />
          <Button type="submit" color="green" size="md" fullWidth disabled={!passwordOk(pw) || busy}>
            {busy ? "One moment..." : "Save my password"}
          </Button>
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setPw("");
              setError(null);
            }}
            className="min-h-11 text-[14px] font-extrabold text-green"
          >
            Cancel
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
