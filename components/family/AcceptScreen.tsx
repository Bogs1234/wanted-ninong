"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { CreamScreen, LoadingScreen, MessageScreen } from "@/components/ui/Screen";
import { Sheet } from "@/components/ui/Sheet";
import { friendlyError } from "@/lib/errors";
import { joinNames } from "@/lib/status";
import { createClient } from "@/lib/supabase/client";
import { useMembership } from "./MemberGate";
import { avatarOf, keys, useLinks, useMembers } from "./useFamilyData";

const RULES = [
  { n: 1, cls: "bg-wanted-bg text-wanted-fg", text: "Relatives who see you anywhere can snap a photo for the kids." },
  { n: 2, cls: "bg-spotted-bg text-spotted-fg", text: "Only the place name is shown, like “SM North.” Never a map." },
  { n: 3, cls: "bg-caught-bg text-caught-fg", text: "You choose your safe places and can delete any photo of you." },
  { n: 4, cls: "bg-[#E8E0F3] text-[#3D2766]", text: "When a kid sends “Huli ka!”, you can surrender and give aguinaldo." },
];

/**
 * D1 "Accept the challenge" (design/screens/Accept.dc.html). Ninong only.
 * Answers exactly the requests whose names are on screen, so a request that arrives
 * while he is reading is never accepted without him seeing it (rule 4).
 */
export function AcceptScreen() {
  const { fid, userId, me } = useMembership();
  const router = useRouter();
  const qc = useQueryClient();
  const members = useMembers(fid);
  const links = useLinks(fid);
  const [confirmNo, setConfirmNo] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const answer = useMutation({
    // `inaanaks` = exactly the kids on screen when he tapped.
    mutationFn: async ({ accept, inaanaks }: { accept: boolean; inaanaks: string[] }) => {
      const { error } = await createClient().rpc("answer_challenge", { fid, accept, inaanaks });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: keys.links(fid) });
      router.push(`/f/${fid}`);
    },
    onError: (e) => {
      setConfirmNo(false);
      setErr(friendlyError(e));
    },
  });

  if (me.role !== "ninong")
    return (
      <MessageScreen
        title="This one is for ninongs"
        body="Only a ninong can accept the challenge."
        action={
          <Button fullWidth color="gold" href={`/f/${fid}`}>
            Back home
          </Button>
        }
      />
    );
  if (members.isPending || links.isPending) return <LoadingScreen />;

  const byId = new Map((members.data ?? []).map((m) => [m.user_id, m]));
  const kids = (links.data ?? [])
    .filter((l) => l.ninong_id === userId && l.status === "requested" && byId.has(l.inaanak_id))
    .map((l) => byId.get(l.inaanak_id)!);
  const shown = kids.map((k) => k.user_id);
  const self = byId.get(userId);

  if (kids.length === 0 && !answer.isPending && !answer.isSuccess)
    return (
      <MessageScreen
        title="No one is asking yet"
        body="When an inaanak wants you on their Wanted list, you’ll see it here."
        action={
          <Button fullWidth color="gold" href={`/f/${fid}`}>
            Back home
          </Button>
        }
      />
    );

  const names = joinNames(kids.map((k) => k.nickname));
  const verb = kids.length === 1 ? "wants" : "want";

  return (
    <CreamScreen className="pb-[26px]">
      <div className="mt-14 flex flex-col items-center">
        <Avatar {...(self ? avatarOf(self) : { name: me.nickname })} size={104} />
        <h1 className="mt-3.5 text-center font-display text-[34px] leading-[1.05] font-extrabold text-red-dark">
          Uh-oh, {me.nickname}!
        </h1>
        <p className="mt-1.5 text-center text-[16px] leading-[1.4] text-muted">
          {names} {verb} to put you on their Wanted list this Christmas.
        </p>
      </div>

      <section className="mt-[18px] flex flex-col gap-3 rounded-[22px] border-2 border-line bg-white px-4 py-3.5">
        <h2 className="font-display text-[18px] font-extrabold">How the game works</h2>
        <ol className="flex flex-col gap-3">
          {RULES.map((r) => (
            <li key={r.n} className="flex items-start gap-3">
              <span
                aria-hidden
                className={`flex h-8 w-8 flex-none items-center justify-center rounded-full font-extrabold ${r.cls}`}
              >
                {r.n}
              </span>
              <span className="text-[14px] leading-[1.35] font-bold">{r.text}</span>
            </li>
          ))}
        </ol>
      </section>

      {err && (
        <p className="mt-3 text-center text-[14px] font-bold text-red" role="alert">
          {err}
        </p>
      )}

      <div className="flex-1" />
      <Button fullWidth className="mt-6" disabled={answer.isPending} onClick={() => answer.mutate({ accept: true, inaanaks: shown })}>
        Accept the challenge!
      </Button>
      <button
        type="button"
        disabled={answer.isPending}
        onClick={() => setConfirmNo(true)}
        className="mt-2 h-11 text-[15px] font-extrabold text-muted"
      >
        Not this year
      </button>

      <Sheet open={confirmNo} onClose={() => setConfirmNo(false)} title="Not this year?">
        <p className="text-[15px] text-muted">
          {names} won’t have you on their Wanted list this Christmas, and they can’t ask again.
        </p>
        <Button fullWidth color="green" onClick={() => setConfirmNo(false)}>
          Wait, I’ll play!
        </Button>
        <button
          type="button"
          disabled={answer.isPending}
          onClick={() => answer.mutate({ accept: false, inaanaks: shown })}
          className="h-11 text-[15px] font-extrabold text-red-dark"
        >
          Yes, not this year
        </button>
      </Sheet>
    </CreamScreen>
  );
}
