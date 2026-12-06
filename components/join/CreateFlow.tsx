"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { BackButton, CreamScreen, LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { friendlyError } from "@/lib/errors";
import { savePicture, type PictureChoice } from "@/lib/picture";
import { FAMILY_NAME_MAX, type Role } from "@/lib/roles";
import { createClient } from "@/lib/supabase/client";
import { ensureSignedIn } from "@/lib/supabase/session";
import { PictureStep } from "./PictureStep";
import { RoleStep } from "./RoleStep";
import { usePicturePrefill } from "./usePicturePrefill";

type Step = "name" | "role" | "picture";

/**
 * Host creates a family: family name -> who are you (A2) -> picture (A3) -> A4 approvals.
 * No design exists for the name step; it follows the Role screen layout.
 * No phone number needed (decided Dec 6): the host is signed in anonymously.
 */
export function CreateFlow() {
  const router = useRouter();
  const nameId = useId();
  const session = useQuery({ queryKey: ["signed-in"], staleTime: Infinity, queryFn: ensureSignedIn });
  const uid = session.data?.id ?? null;
  const prefill = usePicturePrefill(uid);

  const [step, setStep] = useState<Step>("name");
  const [familyName, setFamilyName] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [nickname, setNickname] = useState("");
  const [picture, setPicture] = useState<PictureChoice | null>(null);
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

  async function create() {
    if (!role || !choice || !uid) return;
    setBusy(true);
    setError(null);
    try {
      await savePicture(uid, choice);
      const { data: fid, error: e } = await createClient().rpc("create_family", {
        family_name: familyName.trim(),
        my_nickname: nickname.trim(),
        my_role: role,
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
        role={role}
        nickname={nickname}
        onRole={setRole}
        onNickname={setNickname}
        onBack={() => setStep("name")}
        onNext={() => setStep("picture")}
        subtitle="You’re the host, and you can play too! How will you play?"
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
        onSubmit={create}
        submitLabel="Start our family game"
        busy={busy}
        error={error}
      />
    );
  }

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
        className="mt-1.5 h-[52px] rounded-2xl border-2 border-line bg-white px-4 text-[17px] font-bold text-ink placeholder:font-semibold placeholder:text-muted/60 focus:border-green focus:outline-none"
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
