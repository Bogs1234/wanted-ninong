"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, ImageOff, Image as ImageIcon, Pencil, Spline, UserMinus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Lights } from "@/components/ui/Lights";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { Sheet } from "@/components/ui/Sheet";
import { friendlyError } from "@/lib/errors";
import { ROLE_INFO, ROLES, rolesLabel } from "@/lib/roles";
import { createClient } from "@/lib/supabase/client";
import { FamilyNav } from "./FamilyNav";
import { useMembership } from "./MemberGate";
import { avatarOf, keys, useMembers, type Member } from "./useFamilyData";

type Action = { kind: "remove" | "hide-picture"; member: Member };

/**
 * Family tab: everyone in this family, grouped by role. No design screen; built from the
 * Approve list rows. The host can remove a member or hide their picture (this family only).
 */
export function MembersScreen() {
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const qc = useQueryClient();
  const toast = useToast();
  const [action, setAction] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useMutation({
    mutationFn: async ({ kind, member, undo }: Action & { undo?: boolean }) => {
      const supabase = createClient();
      const args = { fid, member: member.user_id };
      const { error } =
        kind === "remove"
          ? await supabase.rpc("remove_member", args)
          : undo
            ? await supabase.rpc("restore_member_picture", args)
            : await supabase.rpc("remove_member_picture", args);
      if (error) throw error;
    },
    onSuccess: (_d, { kind, member, undo }) => {
      qc.invalidateQueries({ queryKey: keys.members(fid) });
      qc.invalidateQueries({ queryKey: keys.links(fid) });
      setAction(null);
      toast.show(
        kind === "remove"
          ? `${member.nickname} is out of the family game.`
          : undo
            ? `${member.nickname}’s picture is back.`
            : `${member.nickname}’s picture is hidden here.`,
      );
    },
    onError: (e) => setError(friendlyError(e)),
  });

  const list = members.data ?? [];

  return (
    <main className="flex min-h-dvh flex-1 flex-col bg-cream">
      <header className="relative rounded-b-[28px] bg-green px-5 pb-5 text-white">
        <Lights on="green" />
        <div className="pt-[46px]">
          {me.is_host && <div className="text-[13px] font-extrabold tracking-[0.06em] text-mint">YOU’RE THE GAME HOST</div>}
          <h1 className="mt-0.5 font-display text-[30px] leading-[1.05] font-extrabold">Our family</h1>
          <div className="mt-0.5 text-[14px] font-bold text-mint">
            {me.family_name}
            {members.data && ` · ${list.length} ${list.length === 1 ? "player" : "players"}`}
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-4 px-5 pt-4 pb-6">
        {members.isPending && <ListSkeleton rows={4} />}
        {members.isError && (
          <div className="rounded-[18px] border-2 border-line bg-white px-4 py-5 text-center text-[15px] text-muted">
            We couldn’t load the family right now.{" "}
            <button type="button" onClick={() => members.refetch()} className="min-h-11 font-extrabold text-green underline">
              Try again
            </button>
          </div>
        )}
        {members.data && list.length <= 1 && (
          <div className="rounded-[20px] border-2 border-dashed border-line bg-white px-4 py-5 text-center">
            <div className="font-display text-[20px] font-extrabold">It’s just you so far</div>
            <p className="mt-1 text-[15px] text-muted">
              {me.is_host ? "Send the family code to your group chat so everyone can join!" : "Your family will show up here as they join."}
            </p>
            {me.is_host && (
              <Button className="mt-3" fullWidth size="md" color="green" href={`/f/${fid}/approve`}>
                Invite family
              </Button>
            )}
            <Link
              href={`/f/${fid}/roles`}
              className="mt-2.5 flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-line text-[13px] font-extrabold text-green"
            >
              <Pencil size={16} strokeWidth={2.4} aria-hidden />
              Change my roles
            </Link>
          </div>
        )}

        {members.data && list.length > 1 && (
          <Link
            href={`/f/${fid}/board`}
            className="press flex min-h-14 items-center gap-3 rounded-[18px] border-2 border-line bg-white px-4 py-2.5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-wanted-bg text-red">
              <Spline size={22} strokeWidth={2.4} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[17px] leading-tight font-extrabold">See the family board</span>
              <span className="block text-[13px] font-bold text-muted">Who’s looking for which ninong</span>
            </span>
            <ChevronRight size={20} strokeWidth={2.6} className="text-muted" aria-hidden />
          </Link>
        )}

        {members.data &&
          list.length > 1 &&
          ROLES.map((role) => {
            // Grouped by main role (a Ninong + Relative is under Ninongs); the line under the
            // name shows all their roles.
            const group = list.filter((m) => m.role === role);
            if (!group.length) return null;
            return (
              <section key={role} aria-labelledby={`group-${role}`} className="flex flex-col gap-2.5">
                <h2 id={`group-${role}`} className="font-display text-[19px] font-extrabold text-red-dark">
                  {ROLE_INFO[role].label}s · {group.length}
                </h2>
                <ul className="flex flex-col gap-2.5">
                  {group.map((m) => (
                    <li key={m.user_id} className="flex flex-col gap-2 rounded-[18px] border-2 border-line bg-white px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar {...avatarOf(m)} size={44} frame="plain" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[15px] font-extrabold">
                            {m.nickname}
                            {m.user_id === userId && <span className="font-bold text-muted"> (you)</span>}
                          </div>
                          <div className="text-[13px] font-bold text-muted">
                            {m.is_host
                              ? m.roles.length > 1
                                ? `Game host · ${rolesLabel(m.roles)}`
                                : "Game host"
                              : rolesLabel(m.roles)}
                            {m.pictureHidden && " · picture hidden"}
                          </div>
                        </div>
                      </div>
                      {m.user_id === userId && (
                        <Link
                          href={`/f/${fid}/roles`}
                          className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-line text-[13px] font-extrabold text-green"
                        >
                          <Pencil size={16} strokeWidth={2.4} aria-hidden />
                          Change my roles
                        </Link>
                      )}
                      {me.is_host && !m.is_host && m.user_id !== userId && (
                        <div className="flex gap-2">
                          {m.pictureHidden ? (
                            <button
                              type="button"
                              disabled={run.isPending}
                              onClick={() => run.mutate({ kind: "hide-picture", member: m, undo: true })}
                              className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-line text-[13px] font-extrabold text-green"
                            >
                              <ImageIcon size={16} strokeWidth={2.4} aria-hidden />
                              Show picture
                            </button>
                          ) : (
                            m.hasPhoto && (
                              <button
                                type="button"
                                onClick={() => {
                                  setError(null);
                                  setAction({ kind: "hide-picture", member: m });
                                }}
                                className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-line text-[13px] font-extrabold text-ink"
                              >
                                <ImageOff size={16} strokeWidth={2.4} aria-hidden />
                                Remove picture
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setError(null);
                              setAction({ kind: "remove", member: m });
                            }}
                            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-line text-[13px] font-extrabold text-red-dark"
                          >
                            <UserMinus size={16} strokeWidth={2.4} aria-hidden />
                            Remove
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
      </div>

      <Sheet
        open={!!action}
        onClose={() => setAction(null)}
        title={action?.kind === "remove" ? `Remove ${action.member.nickname}?` : "Remove this picture?"}
      >
        {action && (
          <>
            <p className="text-[15px] text-muted">
              {action.kind === "remove"
                ? `${action.member.nickname} won’t see ${me.family_name} anymore. Their posts stay. They can ask to join again with the family code, and you decide.`
                : `In ${me.family_name}, ${action.member.nickname} will show their Christmas buddy instead. Other families are not changed. You can show it again anytime.`}
            </p>
            {error && (
              <p className="text-center text-[14px] font-bold text-red" role="alert">
                {error}
              </p>
            )}
            <Button fullWidth onClick={() => run.mutate(action)} disabled={run.isPending}>
              {run.isPending ? "One moment..." : action.kind === "remove" ? "Yes, remove" : "Yes, remove picture"}
            </Button>
            <Button fullWidth variant="outline" color="green" size="md" onClick={() => setAction(null)}>
              Cancel
            </Button>
          </>
        )}
      </Sheet>

      <FamilyNav active={`/f/${fid}/family`} />
    </main>
  );
}
