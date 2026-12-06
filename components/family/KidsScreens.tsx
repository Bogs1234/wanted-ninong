"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { BackButton, CreamScreen, MessageScreen } from "@/components/ui/Screen";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useMembership } from "./MemberGate";
import { NinongPicker } from "./NinongPicker";
import { avatarOf, useLinks, useMembers } from "./useFamilyData";

/** /f/[fid]/ninongs: an inaanak picks their own ninongs (reachable from B1). */
export function MyNinongsPicker() {
  const { fid, userId, me } = useMembership();
  const router = useRouter();
  if (me.role !== "inaanak") return <HostOnly fid={fid} text="Only inaanaks pick their ninongs." />;
  return <NinongPicker kidId={userId} backHref={`/f/${fid}`} onDone={() => router.push(`/f/${fid}`)} />;
}

function HostOnly({ fid, text }: { fid: string; text: string }) {
  return (
    <MessageScreen
      title="Nothing to see here"
      body={text}
      action={
        <Button fullWidth color="gold" href={`/f/${fid}`}>
          Back home
        </Button>
      }
    />
  );
}

/** /f/[fid]/kids: the host picks ninongs for small kids, one kid at a time. */
export function KidsList() {
  const { fid, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);
  if (!me.is_host) return <HostOnly fid={fid} text="The game host helps the kids pick their ninongs." />;

  const kids = (members.data ?? []).filter((m) => m.role === "inaanak");
  const summary = (kid: string) => {
    const mine = (links.data ?? []).filter((l) => l.inaanak_id === kid);
    const on = mine.filter((l) => l.status === "accepted").length;
    const waiting = mine.filter((l) => l.status === "requested").length;
    if (!mine.length) return "No ninongs picked yet";
    return [on && `${on} on the list`, waiting && `${waiting} waiting`].filter(Boolean).join(" · ") || "No ninongs yet";
  };

  return (
    <CreamScreen>
      <div className="flex items-start gap-3 pt-[52px]">
        <BackButton href={`/f/${fid}`} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[30px] leading-[1.05] font-extrabold text-red-dark">Kids’ ninongs</h1>
          <p className="mt-1.5 text-[15px] leading-snug text-muted">
            Help the little ones pick their ninongs. Tap a kid to start.
          </p>
        </div>
      </div>

      {members.isPending && (
        <div className="mt-6">
          <ListSkeleton rows={3} />
        </div>
      )}
      {!members.isPending && kids.length === 0 && (
        <div className="mt-6 rounded-[20px] border-2 border-line bg-white px-4 py-5 text-center text-[15px] text-muted">
          No inaanaks in the family yet.
        </div>
      )}

      <ul className="stagger mt-5 flex flex-col gap-3">
        {kids.map((k) => (
          <li key={k.user_id}>
            <Link
              href={`/f/${fid}/kids/${k.user_id}`}
              className="flex min-h-[72px] items-center gap-3 rounded-[18px] border-2 border-line bg-white px-3 py-2.5"
            >
              <Avatar {...avatarOf(k)} size={48} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-[18px] leading-tight font-extrabold">{k.nickname}</span>
                <span className="block text-[13px] font-bold text-muted">{summary(k.user_id)}</span>
              </span>
              <ChevronRight size={20} strokeWidth={2.4} className="text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </CreamScreen>
  );
}

/** /f/[fid]/kids/[kidId]: the picker, run by the host on a kid's behalf. */
export function KidPicker() {
  const { kidId } = useParams<{ kidId: string }>();
  const { fid, me } = useMembership();
  const router = useRouter();
  const members = useMembers(fid);
  if (!me.is_host) return <HostOnly fid={fid} text="The game host helps the kids pick their ninongs." />;
  if (members.isPending) return <CreamScreen>{null}</CreamScreen>;

  const kid = members.data?.find((m) => m.user_id === kidId && m.role === "inaanak");
  if (!kid) return <HostOnly fid={fid} text="We couldn’t find that kid in this family." />;
  return (
    <NinongPicker
      kidId={kid.user_id}
      kidName={kid.nickname}
      backHref={`/f/${fid}/kids`}
      onDone={() => router.push(`/f/${fid}/kids`)}
    />
  );
}
