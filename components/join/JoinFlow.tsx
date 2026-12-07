"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { GreenScreen, LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { Parol } from "@/components/ui/icons";
import { friendlyError } from "@/lib/errors";
import { lastFamily } from "@/lib/families";
import { hasAnyPassword } from "@/lib/hostLogin";
import { savePicture, type PictureChoice } from "@/lib/picture";
import type { Role } from "@/lib/roles";
import { createClient } from "@/lib/supabase/client";
import { ensureSignedIn } from "@/lib/supabase/session";
import { JoinAnother } from "./JoinAnother";
import { PasswordStep } from "./PasswordStep";
import { WhoIsThis } from "./SomeoneNew";
import { PictureStep } from "./PictureStep";
import { RoleStep } from "./RoleStep";
import { usePicturePrefill } from "./usePicturePrefill";

type Step = "invite" | "role" | "picture";

/** A1 invite -> A2 who are you -> A3 picture -> "Ask to join". One flow, client state. */
export function JoinFlow() {
  const { code: rawCode } = useParams<{ code: string }>();
  const code = decodeURIComponent(rawCode ?? "").trim().toUpperCase();
  const router = useRouter();

  // Opening the invite signs this device in anonymously (in the browser only).
  const invite = useQuery({
    queryKey: ["invite", code],
    staleTime: Infinity,
    queryFn: async () => {
      const user = await ensureSignedIn();
      const supabase = createClient();
      const { data, error } = await supabase.rpc("family_preview", { code });
      if (error) throw error;
      const family = data?.[0] ?? null;
      if (!family) return { user, family: null, mine: null, known: null };
      const [{ data: mine }, { data: fams }] = await Promise.all([
        supabase.rpc("my_membership", { fid: family.family_id }),
        supabase.rpc("my_families"),
      ]);
      // E1: already playing in another family? Skip nickname + picture (the one you opened last first).
      const others = (fams ?? []).filter((f) => f.status === "approved" && f.family_id !== family.family_id);
      const last = lastFamily();
      const known = others.find((f) => f.family_id === last) ?? others[0] ?? null;
      const isHost = (fams ?? []).some((f) => f.is_host);
      return { user, family, mine: mine?.[0] ?? null, known, isHost };
    },
  });

  const uid = invite.data?.user.id ?? null;
  const prefill = usePicturePrefill(uid);

  const [step, setStep] = useState<Step>("invite");
  const [roles, setRoles] = useState<Role[]>([]);
  const [nickname, setNickname] = useState("");
  const [picture, setPicture] = useState<PictureChoice | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState<string | null>(null);

  // Already in (or waiting for) this family? Ask who is holding the phone (spec §3b).
  const already = invite.data?.mine;
  const alreadyIn = already && (already.status === "approved" || already.status === "pending");

  if (invite.isPending) return <LoadingScreen />;

  if (alreadyIn && invite.data?.family)
    return (
      <WhoIsThis
        name={already.nickname}
        familyName={invite.data.family.name}
        me={{ name: already.nickname, isHost: invite.data.isHost }}
        onMe={() => router.replace(`/f/${invite.data.family!.family_id}`)}
      />
    );

  if (invite.isError)
    return (
      <MessageScreen
        title="Hmm, that didn't work"
        body={friendlyError(invite.error)}
        action={
          <Button fullWidth onClick={() => invite.refetch()}>
            Try again
          </Button>
        }
      />
    );

  const family = invite.data.family;
  if (!family)
    return (
      <MessageScreen
        title="We can't find that family"
        body={
          <>
            The code <b className="font-extrabold text-white">{code || "?"}</b> doesn’t match any family game. Ask
            your family for the newest link!
          </>
        }
        action={
          <Button fullWidth color="gold" href="/">
            Enter a code
          </Button>
        }
      />
    );

  const choice = picture ?? prefill.data?.choice;

  if (invite.data.known)
    return (
      <JoinAnother
        code={code}
        family={family}
        known={invite.data.known}
        picture={prefill.data ?? null}
        onJoined={(fid) => router.replace(`/f/${fid}`)}
        me={{ name: invite.data.known.nickname, isHost: invite.data.isHost }}
      />
    );

  async function askToJoin() {
    if (!roles.length || !choice || !uid) return;
    setBusy(true);
    setError(null);
    try {
      await savePicture(uid, choice);
      const { data: fid, error: joinErr } = await createClient().rpc("join_family", {
        code,
        my_nickname: nickname.trim(),
        my_roles: roles,
      });
      if (joinErr) throw joinErr;
      // No password yet? Offer one, so they can come back on a new phone (Dec 7).
      if (hasAnyPassword(invite.data?.user)) router.replace(`/f/${fid}`);
      else setJoined(fid);
    } catch (e) {
      setError(friendlyError(e));
      setBusy(false);
    }
  }

  if (joined) return <PasswordStep nickname={nickname.trim()} onDone={() => router.replace(`/f/${joined}`)} />;

  if (step === "role")
    return (
      <RoleStep
        roles={roles}
        nickname={nickname}
        onRoles={setRoles}
        onNickname={setNickname}
        onBack={() => setStep("invite")}
        onNext={() => setStep("picture")}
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
        onSubmit={askToJoin}
        submitLabel="Ask to join"
        busy={busy}
        error={error}
      />
    );
  }

  // A1 Invite
  const players = Number(family.players);
  return (
    <GreenScreen>
      <Parol width={140} className="relative mt-[70px]" />
      <div className="relative mt-[18px] text-[14px] font-extrabold tracking-[0.08em] text-mint">
        YOU’RE INVITED TO
      </div>
      <h1 className="relative mt-1 animate-stamp text-center font-display text-[44px] leading-none font-extrabold">Wanted: Ninong</h1>
      <p className="relative mt-2.5 text-center text-[16px] leading-[1.45] text-[#E6F5EC]">
        The Christmas game where the whole family helps the kids find their ninongs!
      </p>

      <div className="relative mt-[22px] flex w-full items-center gap-3 rounded-[22px] bg-cream p-4 text-ink">
        <Avatar name={family.host_nickname ?? family.name} size={52} frame="plain" />
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold text-muted">
            {family.host_nickname ? `${family.host_nickname} invited you to` : "You’re invited to"}
          </div>
          <div className="font-display text-[20px] leading-[1.15] font-extrabold">{family.name}</div>
          <div className="text-[13px] font-bold text-green">
            {players === 1 ? "1 relative playing" : `${players} relatives playing`} all over the Philippines
          </div>
        </div>
      </div>

      <div className="flex-1" />
      <Button className="relative mt-8" fullWidth onClick={() => setStep("role")}>
        Join the family game
      </Button>
      <div className="relative mt-3 text-[13px] font-bold text-mint">No password needed · Takes 10 seconds</div>
    </GreenScreen>
  );
}
