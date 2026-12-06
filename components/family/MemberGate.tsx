"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { myFamiliesKey } from "@/components/families/useMyFamilies";
import { AlertsCard } from "@/components/pwa/AlertsCard";
import { Button } from "@/components/ui/Button";
import { LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import type { Database } from "@/lib/database.types";
import { friendlyError } from "@/lib/errors";
import { rememberFamily } from "@/lib/families";
import { createClient } from "@/lib/supabase/client";
import { currentUser } from "@/lib/supabase/session";
import { useFamilyLive } from "./useFamilyData";

export type MyMembership = Database["public"]["Functions"]["my_membership"]["Returns"][number];

type Ctx = { fid: string; userId: string; me: MyMembership };
const MembershipContext = createContext<Ctx | null>(null);

/** The signed-in member's own membership in this family. Only inside /f/[fid]. */
export function useMembership() {
  const ctx = useContext(MembershipContext);
  if (!ctx) throw new Error("useMembership outside MemberGate");
  return ctx;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Guards everything under /f/[fid]: only approved members see the family (rule 6).
 * Pending -> waiting screen (flips live when the host says yes). Declined/removed/none -> kind message.
 */
export function MemberGate({ children }: { children: ReactNode }) {
  const { fid } = useParams<{ fid: string }>();
  const qc = useQueryClient();

  const q = useQuery({
    queryKey: ["membership", fid],
    queryFn: async () => {
      const user = await currentUser();
      if (!user || !UUID.test(fid)) return { userId: user?.id ?? null, me: null };
      const { data, error } = await createClient().rpc("my_membership", { fid });
      if (error) throw error;
      return { userId: user.id, me: data?.[0] ?? null };
    },
  });

  const userId = q.data?.userId ?? null;

  // Live: my own membership row changes (approved / declined / removed).
  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`my-membership:${fid}:${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "memberships", filter: `user_id=eq.${userId}` },
        (payload) => {
          const row = (payload.new ?? payload.old) as { family_id?: string } | undefined;
          if (!row?.family_id || row.family_id === fid) qc.invalidateQueries({ queryKey: ["membership", fid] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fid, userId, qc]);

  if (q.isPending) return <LoadingScreen />;
  if (q.isError)
    return (
      <MessageScreen
        title="Hmm, that didn't work"
        body={friendlyError(q.error)}
        action={
          <Button fullWidth onClick={() => q.refetch()}>
            Try again
          </Button>
        }
      />
    );

  const me = q.data.me;
  if (!me || !userId || me.status === "removed")
    return (
      <MessageScreen
        title="This family game is private"
        body="Only family members can see it. Ask your family for the invite link!"
        action={
          <Button fullWidth color="gold" href="/">
            Go to start
          </Button>
        }
      />
    );

  if (me.status === "declined")
    return (
      <MessageScreen
        title="Not this time"
        body={`${me.host_nickname ?? "The host"} didn’t say yes to joining ${me.family_name}. If this is your family, ask them to send the link again.`}
        action={
          <Button fullWidth color="gold" href="/">
            Go to start
          </Button>
        }
      />
    );

  if (me.status === "pending") return <WaitingScreen me={me} />;

  return (
    <MembershipContext.Provider value={{ fid, userId, me }}>
      <FamilyLive fid={fid} />
      {children}
    </MembershipContext.Provider>
  );
}

/**
 * One live subscription per family for every page inside it (approved members only).
 * Also marks the family as seen (switcher "new sighting" badge) on the way in and out,
 * and remembers it as the family to open next time.
 */
function FamilyLive({ fid }: { fid: string }) {
  useFamilyLive(fid);
  const qc = useQueryClient();
  useEffect(() => {
    rememberFamily(fid);
    const mark = () =>
      createClient()
        .rpc("mark_family_seen", { fid })
        .then(() => qc.invalidateQueries({ queryKey: myFamiliesKey }));
    mark();
    return () => {
      mark();
    };
  }, [fid, qc]);
  return null;
}

function WaitingScreen({ me }: { me: MyMembership }) {
  const host = me.host_nickname ?? "the host";
  return (
    <MessageScreen
      title={`Waiting for ${host} to say yes`}
      body={
        <>
          <p>
            You asked to join <b className="font-extrabold text-white">{me.family_name}</b> as{" "}
            <b className="font-extrabold text-white">{me.nickname}</b>.
          </p>
          <p className="mt-3">Only family can play, so the host checks first. This page opens by itself when they say yes!</p>
        </>
      }
      action={
        <div className="flex flex-col gap-3">
          <AlertsCard onDark why={`Get a little alert the moment ${host} lets you in.`} />
          <p className="text-center text-[13px] font-bold text-mint" role="status">
            You can close the app. Come back anytime.
          </p>
          <Link
            href={`/families?from=${me.family_id}`}
            className="flex min-h-11 items-center justify-center text-[15px] font-extrabold text-white underline underline-offset-4"
          >
            Your other families
          </Link>
        </div>
      }
    />
  );
}
