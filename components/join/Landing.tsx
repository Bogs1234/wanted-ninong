"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { AddToHomeScreenTip } from "@/components/pwa/AddToHomeScreenTip";
import { Button } from "@/components/ui/Button";
import { GreenScreen, LoadingScreen } from "@/components/ui/Screen";
import { Parol } from "@/components/ui/icons";
import { createClient } from "@/lib/supabase/client";
import { currentUser } from "@/lib/supabase/session";
import { cleanCode, lastFamily } from "@/lib/families";

/** Start page: already in a family -> go there. Otherwise: enter a code, or start a family game. */
export function Landing() {
  const router = useRouter();
  const codeId = useId();
  const [code, setCode] = useState("");

  // Does not create an account: only looks for an existing sign-in.
  const mine = useQuery({
    queryKey: ["my-families"],
    queryFn: async () => {
      const user = await currentUser();
      if (!user) return null;
      const { data } = await createClient()
        .from("memberships")
        .select("family_id, status")
        .eq("user_id", user.id)
        .in("status", ["approved", "pending"])
        .order("created_at", { ascending: false });
      // The family you opened last, else one you're already in, else one you're waiting for.
      const last = lastFamily();
      return (
        data?.find((m) => m.status === "approved" && m.family_id === last) ??
        data?.find((m) => m.status === "approved") ??
        data?.[0] ??
        null
      );
    },
  });

  const target = mine.data?.family_id;
  useEffect(() => {
    if (target) router.replace(`/f/${target}`);
  }, [target, router]);

  if (mine.isPending || target) return <LoadingScreen />;

  const clean = cleanCode(code);
  const go = () => clean.length === 6 && router.push(`/join/${clean}`);

  return (
    <GreenScreen>
      <Parol width={120} className="relative mt-[70px]" />
      <h1 className="relative mt-5 text-center font-display text-[44px] leading-none font-extrabold">Wanted: Ninong</h1>
      <p className="relative mt-3 max-w-[320px] text-center text-[16px] leading-[1.45] text-[#E6F5EC]">
        The Christmas game where the whole family helps the kids find their ninongs!
      </p>

      <form
        className="relative mt-7 flex w-full flex-col gap-2 rounded-[22px] bg-cream p-4 text-ink"
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
      >
        <label htmlFor={codeId} className="font-display text-[19px] font-extrabold">
          Have a family code?
        </label>
        <div className="flex gap-2">
          <input
            id={codeId}
            value={clean}
            onChange={(e) => setCode(e.target.value)}
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={6}
            placeholder="PAROL7"
            className="h-[54px] min-w-0 flex-1 rounded-2xl border-2 border-line bg-white px-4 font-display text-[24px] font-extrabold tracking-[0.14em] text-red uppercase placeholder:text-muted/40 focus:border-green focus:outline-none"
          />
          <Button type="submit" size="md" disabled={clean.length !== 6}>
            Go
          </Button>
        </div>
      </form>

      <Link
        href="/restore"
        className="relative mt-4 flex min-h-11 items-center justify-center text-[15px] font-extrabold text-mint underline underline-offset-4"
      >
        I’ve played before (new phone)
      </Link>

      <div className="flex-1" />
      <div className="relative mt-8 w-full text-ink">
        <AddToHomeScreenTip />
      </div>
      <Button className="relative mt-4" color="gold" fullWidth href="/new">
        Start a family game
      </Button>
      <div className="relative mt-3 text-[13px] font-bold text-mint">For grown-ups · You’ll be the game host</div>
    </GreenScreen>
  );
}
