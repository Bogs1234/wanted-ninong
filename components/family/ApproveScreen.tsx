"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, QrCode, X } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Lights } from "@/components/ui/Lights";
import { BackButton, MessageScreen } from "@/components/ui/Screen";
import { Sheet } from "@/components/ui/Sheet";
import { friendlyError } from "@/lib/errors";
import { ROLE_INFO, type Role } from "@/lib/roles";
import { createClient } from "@/lib/supabase/client";
import { useMembership } from "./MemberGate";
import { ReportedPosts } from "./ReportedPosts";

type Person = { user_id: string; nickname: string; role: Role; status: string };

/** A4 "Who wants to join?". Matches design/screens/Approve.dc.html. Host only. */
export function ApproveScreen() {
  const { fid, me } = useMembership();
  if (!me.is_host)
    return (
      <MessageScreen
        title="Only the host can see this"
        body="The game host says yes to new family members."
        action={
          <Button fullWidth color="gold" href={`/f/${fid}`}>
            Back home
          </Button>
        }
      />
    );
  return <HostApprovals />;
}

function HostApprovals() {
  const { fid, me } = useMembership();
  const qc = useQueryClient();
  const supabase = createClient();
  const [qrOpen, setQrOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [joined, setJoined] = useState<Person[]>([]);

  const family = useQuery({
    queryKey: ["family", fid],
    queryFn: async () => {
      const { data, error } = await supabase.from("families").select("name, invite_code").eq("id", fid).single();
      if (error) throw error;
      return data;
    },
  });

  const people = useQuery({
    queryKey: ["members", fid],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("memberships")
        .select("user_id, nickname, role, status")
        .eq("family_id", fid)
        .in("status", ["pending", "approved"])
        .order("created_at");
      if (error) throw error;
      return data as Person[];
    },
  });

  // Live: new join requests show up without reloading.
  useEffect(() => {
    const channel = supabase
      .channel(`members:${fid}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "memberships", filter: `family_id=eq.${fid}` }, () =>
        qc.invalidateQueries({ queryKey: ["members", fid] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [fid, qc, supabase]);

  const review = useMutation({
    mutationFn: async ({ person, approve }: { person: Person; approve: boolean }) => {
      const { error } = await supabase.rpc("review_member", { fid, member: person.user_id, approve });
      if (error) throw error;
    },
    onSuccess: (_d, { person, approve }) => {
      if (approve) setJoined((j) => [...j, person]);
      qc.invalidateQueries({ queryKey: ["members", fid] });
      qc.invalidateQueries({ queryKey: ["pending-count", fid] });
    },
    onError: (e) => setToast(friendlyError(e)),
  });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const code = family.data?.invite_code;
  const link = code && typeof window !== "undefined" ? `${window.location.origin}/join/${code}` : "";
  const pending = (people.data ?? []).filter((p) => p.status === "pending");
  const players = (people.data ?? []).filter((p) => p.status === "approved").length;
  const list: (Person & { justJoined?: boolean })[] = [
    ...pending,
    ...joined.filter((j) => !pending.some((p) => p.user_id === j.user_id)).map((j) => ({ ...j, justJoined: true })),
  ];

  async function share() {
    if (!code || !family.data) return;
    const text = `Join ${family.data.name} in Wanted: Ninong, our family Christmas game! Family code: ${code}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Wanted: Ninong", text, url: link });
        return;
      }
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return; // they closed the share menu
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${link}`);
      setToast("Link copied! Paste it in your family group chat.");
    } catch {
      setToast(`Share this link: ${link}`);
    }
  }

  return (
    <main className="flex min-h-dvh flex-1 flex-col">
      <header className="relative rounded-b-[28px] bg-green px-5 pb-5 text-white">
        <Lights on="green" />
        <div className="flex items-start gap-3 pt-[46px]">
          <BackButton href={`/f/${fid}`} />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-extrabold tracking-[0.06em] text-mint">YOU’RE THE GAME HOST</div>
            <h1 className="mt-0.5 font-display text-[30px] leading-[1.05] font-extrabold">Who wants to join?</h1>
            <div className="mt-0.5 text-[14px] font-bold text-mint">
              {me.family_name} · {players} {players === 1 ? "player" : "players"}
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-5 pt-4 pb-7">
        <div className="flex flex-col gap-2.5 rounded-[20px] border-2 border-dashed border-red bg-white p-3.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[12px] font-extrabold tracking-[0.05em] text-muted">FAMILY CODE</div>
              <div className="font-display text-[28px] leading-[1.1] font-extrabold tracking-[0.14em] text-red">
                {code ?? "······"}
              </div>
            </div>
            <button
              type="button"
              aria-label="Show QR code"
              onClick={() => setQrOpen(true)}
              disabled={!code}
              className="flex h-[52px] w-[52px] items-center justify-center rounded-[14px] border-2 border-line bg-cream text-ink"
            >
              <QrCode size={28} strokeWidth={2} aria-hidden />
            </button>
          </div>
          <button
            type="button"
            onClick={share}
            disabled={!code}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-green font-display text-[17px] font-extrabold text-white active:translate-y-px"
          >
            <MessageCircle size={20} strokeWidth={2.4} aria-hidden />
            Send to family group chat
          </button>
        </div>

        <div className="mt-0.5 flex items-baseline justify-between gap-2">
          <h2 className="font-display text-[20px] font-extrabold text-red-dark">Waiting for you</h2>
          <div className="text-[13px] font-bold text-muted">Only say yes to family!</div>
        </div>

        {people.isPending && <p className="text-muted" role="status">One moment...</p>}
        {!people.isPending && list.length === 0 && (
          <div className="rounded-[18px] border-2 border-line bg-white px-4 py-5 text-center text-[15px] text-muted">
            No one is waiting yet. Send the code to your family group chat!
          </div>
        )}

        <ul className="flex flex-col gap-3" aria-live="polite">
          {list.map((p) => (
            <li
              key={p.user_id}
              className="flex items-center gap-2.5 rounded-[18px] border-2 border-line bg-white px-3 py-2.5"
            >
              <Avatar name={p.nickname} size={44} frame="plain" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-extrabold">{p.nickname}</div>
                <span className={`rounded-full px-2 py-0.5 text-[12px] font-extrabold ${ROLE_INFO[p.role].tag}`}>
                  {ROLE_INFO[p.role].label}
                </span>
              </div>
              {p.justJoined ? (
                <span className="text-[14px] font-extrabold text-green">Joined</span>
              ) : (
                <>
                  <button
                    type="button"
                    aria-label={`Say no to ${p.nickname}`}
                    disabled={review.isPending}
                    onClick={() => review.mutate({ person: p, approve: false })}
                    className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-line bg-white text-muted"
                  >
                    <X size={18} strokeWidth={3} aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={`Yes to ${p.nickname}`}
                    disabled={review.isPending}
                    onClick={() => review.mutate({ person: p, approve: true })}
                    className="h-11 rounded-full bg-red px-4 text-[15px] font-extrabold text-white active:translate-y-px"
                  >
                    Yes!
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>

        <ReportedPosts />
      </div>

      {toast && (
        <div
          role="status"
          className="fixed inset-x-0 bottom-6 z-40 mx-auto w-fit max-w-[440px] rounded-2xl bg-ink px-4 py-3 text-center text-[14px] font-bold text-white"
        >
          {toast}
        </div>
      )}

      <QrSheet
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        code={code ?? ""}
        link={link}
        onNewCode={async () => {
          const { error } = await supabase.rpc("regenerate_invite_code", { fid });
          if (error) throw error;
          await qc.invalidateQueries({ queryKey: ["family", fid] });
        }}
      />
    </main>
  );
}

function QrSheet({
  open,
  onClose,
  code,
  link,
  onNewCode,
}: {
  open: boolean;
  onClose: () => void;
  code: string;
  link: string;
  onNewCode: () => Promise<void>;
}) {
  // QR is drawn on this phone; the link never goes to an outside QR service.
  const qr = useQuery({
    queryKey: ["qr", link],
    enabled: open && !!link,
    staleTime: Infinity,
    queryFn: () =>
      QRCode.toString(link, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#2B1B17", light: "#FFFFFF" } }),
  });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function close() {
    setConfirming(false);
    setErr(null);
    onClose();
  }

  return (
    <Sheet open={open} onClose={close} title="Scan to join">
      <p className="text-[14px] text-muted">Family can scan this with their phone camera to join.</p>
      <div className="mx-auto w-full max-w-[260px] rounded-[20px] border-2 border-line bg-white p-3">
        {qr.data ? (
          <div
            role="img"
            aria-label={`QR code for family code ${code}`}
            className="[&>svg]:h-auto [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: qr.data }}
          />
        ) : (
          <div className="aspect-square" />
        )}
      </div>
      <div className="text-center font-display text-[28px] font-extrabold tracking-[0.14em] text-red">{code}</div>

      {!confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="min-h-11 self-center text-[14px] font-extrabold text-green underline underline-offset-4"
        >
          Make a new code
        </button>
      ) : (
        <div className="rounded-[18px] border-2 border-line bg-white p-3.5">
          <p className="text-[15px] font-bold">
            Make a new code? The old link and QR code will stop working. People already in the family stay in.
          </p>
          {err && (
            <p className="mt-2 text-[14px] font-bold text-red" role="alert">
              {err}
            </p>
          )}
          <div className="mt-3 flex gap-2.5">
            <Button size="md" variant="outline" color="green" className="flex-1" onClick={() => setConfirming(false)}>
              Keep this one
            </Button>
            <Button
              size="md"
              className="flex-1"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setErr(null);
                try {
                  await onNewCode();
                  setConfirming(false);
                } catch (e) {
                  setErr(friendlyError(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              New code
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
