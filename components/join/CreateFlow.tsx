"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { PasswordField } from "@/components/settings/PasswordField";
import { setHostPassword } from "@/components/settings/hostPassword";
import { Button } from "@/components/ui/Button";
import { BackButton, CreamScreen, LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { friendlyError } from "@/lib/errors";
import { hasHostPassword, HOST_PASSWORD_MIN, passwordError, passwordOk } from "@/lib/hostLogin";
import { savePicture, type PictureChoice } from "@/lib/picture";
import { FAMILY_NAME_MAX, type Role } from "@/lib/roles";
import { createClient } from "@/lib/supabase/client";
import { ensureSignedIn } from "@/lib/supabase/session";
import { PictureStep } from "./PictureStep";
import { RoleStep } from "./RoleStep";
import { usePicturePrefill } from "./usePicturePrefill";

type Step = "name" | "role" | "picture" | "password";

/**
 * Host creates a family: family name -> who are you (A2) -> picture (A3) -> host password -> A4.
 * No design exists for the name and password steps; they follow the Role screen layout.
 * No phone number (decided Dec 6). The host password brings their families back on a new phone
 * (family code + password); a host who already has one skips that step.
 */
export function CreateFlow() {
  const router = useRouter();
  const nameId = useId();
  const session = useQuery({ queryKey: ["signed-in"], staleTime: Infinity, queryFn: ensureSignedIn });
  const uid = session.data?.id ?? null;
  const prefill = usePicturePrefill(uid);

  const [step, setStep] = useState<Step>("name");
  const [familyName, setFamilyName] = useState("");
  const [roles, setRoles] = useState<Role[]>([]);
  const [nickname, setNickname] = useState("");
  const [picture, setPicture] = useState<PictureChoice | null>(null);
  const [password, setPassword] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (session.isPending) return <LoadingScreen />;
  if (session.isError)
    return (
      <MessageScreen
        title="Hmm, that didn't work"
        body={friendlyError(session.error)}
        action={
          <Button fullWidth onClick={() => session.refetch()}>
            Try again
          </Button>
        }
      />
    );

  const nameOk = familyName.trim().length >= 2;
  const choice = picture ?? prefill.data?.choice;
  const needsPassword = !hasHostPassword(session.data) && !passwordSaved;

  async function create() {
    if (!roles.length || !choice || !uid) return;
    setBusy(true);
    setError(null);
    if (needsPassword) {
      try {
        await setHostPassword(password);
        setPasswordSaved(true);
      } catch (e) {
        setError(passwordError(e));
        setBusy(false);
        return;
      }
    }
    try {
      await savePicture(uid, choice);
      const { data: fid, error: e } = await createClient().rpc("create_family", {
        family_name: familyName.trim(),
        my_nickname: nickname.trim(),
        my_roles: roles,
      });
      if (e) throw e;
      router.replace(`/f/${fid}/approve`);
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  }

  if (step === "role")
    return (
      <RoleStep
        roles={roles}
        nickname={nickname}
        onRoles={setRoles}
        onNickname={setNickname}
        onBack={() => setStep("name")}
        onNext={() => setStep("picture")}
        subtitle="You’re the host, and you can play too! Pick all that fit."
      />
    );

  if (step === "picture") {
    if (!choice) return <LoadingScreen />;
    return (
      <PictureStep
        nickname={nickname}
        value={choice}
        existingPhotoUrl={prefill.data?.photoUrl ?? null}
        onChange={setPicture}
        onBack={() => setStep("role")}
        onSubmit={needsPassword ? () => setStep("password") : create}
        submitLabel={needsPassword ? "Next" : "Start our family game"}
        busy={busy}
        error={needsPassword ? null : error}
      />
    );
  }

  if (step === "password")
    return (
      <CreamScreen>
        <div className="mt-[46px] flex items-center gap-2.5">
          <BackButton onClick={() => setStep("picture")} />
          <h1 className="font-display text-[30px] leading-[1.05] font-extrabold text-red-dark">Your host password</h1>
        </div>
        <p className="mt-1.5 text-[15px] text-muted">
          Got a new phone later? Type your family code and this password, and all your families come back.
        </p>

        <form
          className="mt-6 flex flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            if (passwordOk(password) && !busy) create();
          }}
        >
          <PasswordField
            label="Pick a password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            hint={`At least ${HOST_PASSWORD_MIN} letters or numbers. Write it down somewhere safe. Your family never sees it.`}
          />
          {error && (
            <p className="mt-3 text-center text-[14px] font-bold text-red" role="alert">
              {error}
            </p>
          )}
          <div className="flex-1" />
          <Button type="submit" className="mt-6" fullWidth disabled={!passwordOk(password) || busy}>
            {busy ? "One moment..." : "Start our family game"}
          </Button>
        </form>
      </CreamScreen>
    );

  return (
    <CreamScreen>
      <div className="mt-[46px] flex items-center gap-2.5">
        <BackButton href="/" />
        <h1 className="font-display text-[30px] leading-[1.05] font-extrabold text-red-dark">Start a family game</h1>
      </div>
      <p className="mt-1.5 text-[15px] text-muted">
        For grown-ups. You’ll be the game host and say yes to everyone who joins.
      </p>

      <label htmlFor={nameId} className="mt-6 font-display text-[17px] font-extrabold">
        What’s your family called?
      </label>
      <input
        id={nameId}
        value={familyName}
        onChange={(e) => setFamilyName(e.target.value)}
        maxLength={FAMILY_NAME_MAX}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="next"
        placeholder="Santos–Reyes Clan"
        onKeyDown={(e) => e.key === "Enter" && nameOk && setStep("role")}
        className="mt-1.5 h-[52px] rounded-2xl border-2 border-line bg-white px-4 text-[17px] font-bold text-ink placeholder:font-semibold placeholder:text-muted/60 focus:border-green"
      />
      <p className="mt-1.5 text-[12px] text-muted">Everyone in your family game will see this name.</p>

      <div className="flex-1" />
      <Button className="mt-6" fullWidth onClick={() => setStep("role")} disabled={!nameOk}>
        Next
      </Button>
      <p className="mt-2.5 text-center text-[13px] font-bold text-muted">Next, tell us who you are</p>
    </CreamScreen>
  );
}
