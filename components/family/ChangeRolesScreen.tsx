"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { myFamiliesKey } from "@/components/families/useMyFamilies";
import { RoleStep } from "@/components/join/RoleStep";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { friendlyError } from "@/lib/errors";
import { dropsInaanak, lockedRolesFor, sameRoles, type Role } from "@/lib/roles";
import { createClient } from "@/lib/supabase/client";
import { useMembership } from "./MemberGate";
import { keys, useLinks } from "./useFamilyData";

/**
 * /f/[fid]/roles: change your own roles and nickname in this family (migration 0012).
 * Reuses A2. Anyone can switch, but a Ninong the kids already challenged keeps Ninong.
 * A kid who stops being an Inaanak is asked first: their hunts here end.
 */
export function ChangeRolesScreen() {
  const { fid, userId, me } = useMembership();
  const router = useRouter();
  const qc = useQueryClient();
  const links = useLinks(fid);
  const start = (me.roles ?? [me.role]) as Role[];
  const [roles, setRoles] = useState<Role[]>(start);
  const [nickname, setNickname] = useState(me.nickname);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const back = `/f/${fid}/family`;

  const all = links.data ?? [];
  // Until links load, treat a Ninong as challenged (the server checks again anyway).
  const challenged =
    links.isPending || all.some((l) => l.ninong_id === userId && (l.status === "requested" || l.status === "accepted"));
  const hunts = all.filter(
    (l) =>
      l.inaanak_id === userId &&
      (l.status === "requested" || (l.status === "accepted" && l.catch_status !== "surrendered")),
  ).length;
  const lockedNinong = challenged && start.includes("ninong");

  async function save() {
    setConfirm(false);
    setBusy(true);
    setError(null);
    const { error } = await createClient().rpc("update_my_roles", { fid, my_roles: roles, nick: nickname.trim() });
    if (error) {
      setError(friendlyError(error));
      setBusy(false);
      return;
    }
    // Main role picks the home screen; lists show roles and nicknames.
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["membership", fid] }),
      qc.invalidateQueries({ queryKey: myFamiliesKey }),
      qc.invalidateQueries({ queryKey: keys.members(fid) }),
      qc.invalidateQueries({ queryKey: keys.links(fid) }),
    ]);
    router.push(`/f/${fid}`);
  }

  // Opened from the Family tab or from Me: go back where they came from.
  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push(back);
  }

  function next() {
    if (sameRoles(roles, start) && nickname.trim() === me.nickname) return goBack();
    if (dropsInaanak(start, roles) && hunts > 0) return setConfirm(true);
    save();
  }

  return (
    <>
      <RoleStep
        title="My roles"
        subtitle={`How you play in ${me.family_name}. Pick all that fit.`}
        roles={roles}
        nickname={nickname}
        onRoles={(r) => {
          setError(null);
          setRoles(r);
        }}
        onNickname={(n) => {
          setError(null);
          setNickname(n);
        }}
        locked={lockedRolesFor(start, challenged)}
        rolesNote={
          lockedNinong
            ? "The kids already challenged you, so you stay a Ninong here. You can still add or remove Relative and Friend."
            : "Grown-ups can pick more than one. An Inaanak plays as just an Inaanak. Your other families don’t change."
        }
        onBack={goBack}
        onNext={next}
        nextLabel={busy ? "One moment..." : "Save"}
        nextHint={null}
        busy={busy}
        error={error}
      />
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Stop being an Inaanak here?">
        <p className="text-[15px] text-muted">
          Your hunt for {hunts === 1 ? "your ninong" : `${hunts} ninongs`} in {me.family_name} will stop. Ninongs you
          already caught stay caught.
        </p>
        <Button fullWidth onClick={save} disabled={busy}>
          Yes, save
        </Button>
        <Button fullWidth variant="outline" color="green" size="md" onClick={() => setConfirm(false)}>
          Keep me an Inaanak
        </Button>
      </Sheet>
    </>
  );
}
