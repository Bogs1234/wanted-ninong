"use client";

import { useQuery } from "@tanstack/react-query";
import { Baby, Flag, UserPlus } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useMembership } from "./MemberGate";
import { useReports } from "./ReportedPosts";

/** Host-only shortcuts on every home: approvals (A4) and picking ninongs for small kids. */
export function HostTools() {
  const { fid, me } = useMembership();
  const pending = useQuery({
    queryKey: ["pending-count", fid],
    enabled: me.is_host,
    queryFn: async () => {
      const { count } = await createClient()
        .from("memberships")
        .select("user_id", { count: "exact", head: true })
        .eq("family_id", fid)
        .eq("status", "pending");
      return count ?? 0;
    },
  });
  const reports = useReports(fid, me.is_host);
  if (!me.is_host) return null;
  const reported = reports.data?.length ?? 0;

  const tile =
    "flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-line bg-white px-3 text-[14px] font-extrabold";
  return (
    <section aria-label="Game host" className="flex flex-col gap-2">
      <div className="text-[12px] font-extrabold tracking-[0.05em] text-muted">YOU’RE THE GAME HOST</div>
      <div className="flex gap-2.5">
        <Link href={`/f/${fid}/approve`} className={`${tile} text-green`}>
          <UserPlus size={20} strokeWidth={2.4} aria-hidden />
          {pending.data ? `Who wants to join? (${pending.data})` : "Invite family"}
        </Link>
        <Link href={`/f/${fid}/kids`} className={`${tile} text-red-dark`}>
          <Baby size={20} strokeWidth={2.4} aria-hidden />
          Kids’ ninongs
        </Link>
      </div>
      {reported > 0 && (
        <Link href={`/f/${fid}/approve#reports`} className={`${tile} border-red text-red`}>
          <Flag size={20} strokeWidth={2.4} aria-hidden />
          {reported === 1 ? "1 post was reported" : `${reported} posts were reported`}
        </Link>
      )}
    </section>
  );
}
