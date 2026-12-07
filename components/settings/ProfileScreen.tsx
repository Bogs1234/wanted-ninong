"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMyFamilies } from "@/components/families/useMyFamilies";
import { PictureStep } from "@/components/join/PictureStep";
import { usePicturePrefill } from "@/components/join/usePicturePrefill";
import { Button } from "@/components/ui/Button";
import { LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { friendlyError } from "@/lib/errors";
import { savePicture, type PictureChoice } from "@/lib/picture";
import { HostPasswordCard, RecoveryNote } from "./HostPasswordCard";
import { MyRolesCard } from "./MyRolesCard";
import { useBackHref } from "./useBackHref";

/**
 * /me: change picture, Christmas buddy and Santa hat (one picture in every family), and, for
 * hosts only, set or change the host password. Reuses A3 (design/screens/Profile.dc.html).
 */
export function ProfileScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const back = useBackHref();
  const fams = useMyFamilies();
  const uid = fams.data?.user?.id ?? null;
  const prefill = usePicturePrefill(uid);
  const [picture, setPicture] = useState<PictureChoice | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (fams.isPending || (uid && prefill.isPending)) return <LoadingScreen />;
  if (!uid)
    return (
      <MessageScreen
        title="No families yet"
        body="Open your family's invite link to start playing!"
        action={
          <Button fullWidth color="gold" href="/">
            Go to start
          </Button>
        }
      />
    );

  const families = fams.data?.families ?? [];
  const here = families.find((f) => f.family_id === back.fid) ?? families.find((f) => f.status === "approved");
  const choice = picture ?? prefill.data?.choice;
  if (!choice) return <LoadingScreen />;

  async function save() {
    if (!uid || !choice) return;
    setBusy(true);
    setError(null);
    try {
      await savePicture(uid, choice);
      setPicture(null);
      setSaved(true);
      // Everyone's cached member lists (with my picture) and my prefill.
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["my-profile", uid] }),
        qc.invalidateQueries({ queryKey: ["family-members"] }),
      ]);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <PictureStep
      title="My picture"
      subtitle={here ? `Your family sees this, ${here.nickname}. Same picture in every family.` : "Same picture in every family."}
      nickname={here?.nickname ?? ""}
      value={choice}
      existingPhotoUrl={prefill.data?.photoUrl ?? null}
      onChange={(v) => {
        setSaved(false);
        setPicture(v);
      }}
      onBack={() => router.push(back.href)}
      onSubmit={save}
      submitLabel={saved && !picture ? "Saved!" : "Save my picture"}
      busy={busy}
      error={error}
    >
      {here?.status === "approved" && (
        <MyRolesCard fid={here.family_id} familyName={here.family_name} roles={here.roles} />
      )}
      {families.some((f) => f.is_host && f.status === "approved") ? <HostPasswordCard /> : <RecoveryNote />}
    </PictureStep>
  );
}
