"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Lights } from "@/components/ui/Lights";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { layoutBoard, type CardKind } from "@/lib/board";
import { FamilyNav } from "./FamilyNav";
import { useMembership } from "./MemberGate";
import { avatarOf, useLinks, useMembers, type Member } from "./useFamilyData";

/** Widest the board gets (480px column minus 20px padding each side). */
const MAX_WIDTH = 440;

const BAND_LABEL: Record<CardKind, string> = {
  ninong: "Ninongs",
  inaanak: "Inaanaks",
  other: "Relatives and friends",
};

const CARD_BORDER: Record<CardKind, string> = {
  ninong: "border-gold",
  inaanak: "border-red",
  other: "border-line",
};

/** Bulb colours along a caught string (same as the Lights strip). */
const BULBS = ["#C62828", "#FFFFFF", "#17603A", "#F4B400"];

/**
 * Family board: everyone as a square card. Each inaanak hangs from their ninongs on a string
 * (red yarn while looking, a gold light string once caught). Relatives and friends are scattered
 * underneath. No design screen; built from the tokens. Read-only.
 */
export function BoardScreen() {
  const { fid, userId, me } = useMembership();
  const members = useMembers(fid);
  const links = useLinks(fid);

  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setWidth(Math.min(MAX_WIDTH, Math.floor(el.clientWidth)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const list = useMemo(() => members.data ?? [], [members.data]);
  const byId = useMemo(() => new Map(list.map((m) => [m.user_id, m])), [list]);
  const board = useMemo(
    () => (width && members.data && links.data ? layoutBoard(list, links.data, width) : null),
    [width, list, members.data, links.data],
  );

  const failed = members.isError || links.isError;
  const loading = !failed && (members.isPending || links.isPending);
  const ninong = me.role === "ninong";

  return (
    <main className="flex min-h-dvh flex-1 flex-col bg-cream">
      {/* A bottom-nav tab for everyone: gold header for a ninong, like his home. */}
      <header className={`relative rounded-b-[28px] px-5 pb-5 text-white ${ninong ? "bg-gold-dark" : "bg-green"}`}>
        <Lights on={ninong ? "gold" : "green"} />
        <div className="pt-[46px]">
          <div className="min-w-0">
            <h1 className="font-display text-[30px] leading-[1.05] font-extrabold">Family board</h1>
            <div className={`mt-0.5 truncate text-[14px] font-bold ${ninong ? "text-paper" : "text-mint"}`}>
              {me.family_name}
              {members.data && ` · ${list.length} ${list.length === 1 ? "player" : "players"}`}
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col px-5 pt-4 pb-6">
        {loading && <ListSkeleton rows={4} label="Loading the board" />}
        {failed && (
          <div className="rounded-[18px] border-2 border-line bg-white px-4 py-5 text-center text-[15px] text-muted">
            We couldn’t load the board right now.{" "}
            <button
              type="button"
              onClick={() => {
                members.refetch();
                links.refetch();
              }}
              className="min-h-11 font-extrabold text-green underline"
            >
              Try again
            </button>
          </div>
        )}

        {board && board.strings.length > 0 && <Legend />}
        {board && board.strings.length === 0 && list.length > 1 && (
          <p className="mb-3 text-center text-[14px] font-bold text-muted">
            No strings yet. They show up when a ninong says yes to an inaanak.
          </p>
        )}

        <div ref={wrap} className="w-full">
          {board && (
            <div className="relative mx-auto" style={{ width: board.width, height: board.height }}>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-visible"
                width={board.width}
                height={board.height}
              >
                {board.strings.map((s) => (
                  <g key={`${s.ninongId}>${s.inaanakId}`}>
                    {s.caught ? (
                      <>
                        <path d={s.d} fill="none" stroke="#9A5C00" strokeWidth={4} strokeLinecap="round" opacity={0.35} />
                        <path d={s.d} fill="none" stroke="#F4B400" strokeWidth={3} strokeLinecap="round" />
                        {s.bulbs.map((b, i) => (
                          <g key={i}>
                            <circle cx={b.x} cy={b.y} r={5.5} fill="#FFFFFF" opacity={0.7} />
                            <circle cx={b.x} cy={b.y} r={4} fill={BULBS[i % BULBS.length]} stroke="#9A5C00" strokeWidth={1} />
                          </g>
                        ))}
                      </>
                    ) : (
                      <>
                        <path d={s.d} fill="none" stroke="#8E1B1B" strokeWidth={3.5} strokeLinecap="round" opacity={0.25} />
                        <path
                          d={s.d}
                          fill="none"
                          stroke="#C62828"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeDasharray="10 3"
                        />
                      </>
                    )}
                  </g>
                ))}
              </svg>

              {board.bands.map((b) => (
                <div
                  key={b.kind}
                  aria-hidden="true"
                  className="absolute left-0 rounded-full bg-cream pr-2 text-[12px] font-extrabold tracking-[0.06em] text-muted uppercase"
                  style={{ top: b.y }}
                >
                  {BAND_LABEL[b.kind]}
                </div>
              ))}

              <ul aria-label="Players">
                {board.cards.map((c) => {
                  const m = byId.get(c.id)!;
                  return (
                    <li
                      key={c.id}
                      className="absolute"
                      style={{
                        left: c.x,
                        top: c.y,
                        width: board.card,
                        height: board.card,
                        transform: c.rotate ? `rotate(${c.rotate}deg)` : undefined,
                      }}
                    >
                      <PlayerCard
                        member={m}
                        kind={c.kind}
                        isMe={c.id === userId}
                        href={c.kind === "ninong" ? `/f/${fid}/wanted/${c.id}` : undefined}
                      />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {board && board.strings.length > 0 && (
          <ul className="sr-only" aria-label="Who is looking for whom">
            {board.strings.map((s) => {
              const kid = byId.get(s.inaanakId)!.nickname;
              const ninong = byId.get(s.ninongId)!.nickname;
              return (
                <li key={`${s.ninongId}>${s.inaanakId}`}>
                  {s.caught ? `${kid} caught ${ninong}` : `${kid} is looking for ${ninong}`}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <FamilyNav active={`/f/${fid}/board`} />
    </main>
  );
}

function PlayerCard({ member, kind, isMe, href }: { member: Member; kind: CardKind; isMe: boolean; href?: string }) {
  const cls = `flex h-full w-full flex-col items-center justify-end gap-1 rounded-[18px] border-2 bg-white px-1.5 pb-2 shadow-[0_3px_0_var(--color-line)] ${
    isMe ? "border-green" : CARD_BORDER[kind]
  }`;
  const body = (
    <>
      <Avatar {...avatarOf(member)} size={46} frame="plain" />
      <span className="w-full truncate text-center text-[13px] leading-tight font-extrabold text-ink">
        {isMe ? "You" : member.nickname}
      </span>
    </>
  );
  if (href)
    return (
      <Link href={href} aria-label={`${member.nickname}’s wanted poster`} className={`press ${cls}`}>
        {body}
      </Link>
    );
  return <div className={cls}>{body}</div>;
}

function Legend() {
  return (
    <div className="mb-3 flex items-center justify-center gap-5 text-[13px] font-bold text-muted">
      <span className="flex items-center gap-1.5">
        <svg aria-hidden="true" width="30" height="12" viewBox="0 0 30 12">
          <path d="M2 4 C 10 12, 20 -2, 28 8" fill="none" stroke="#C62828" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="6 2" />
        </svg>
        Still looking
      </span>
      <span className="flex items-center gap-1.5">
        <svg aria-hidden="true" width="30" height="12" viewBox="0 0 30 12">
          <path d="M2 4 C 10 12, 20 -2, 28 8" fill="none" stroke="#F4B400" strokeWidth="3" strokeLinecap="round" />
          <circle cx="15" cy="5.5" r="3" fill="#C62828" stroke="#9A5C00" strokeWidth="1" />
        </svg>
        Caught!
      </span>
    </div>
  );
}
