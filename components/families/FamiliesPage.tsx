"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Lights } from "@/components/ui/Lights";
import { Button } from "@/components/ui/Button";
import { MessageScreen } from "@/components/ui/Screen";
import { Sheet } from "@/components/ui/Sheet";
import { lastFamily } from "@/lib/families";
import { FamilyList } from "./FamilySwitcher";
import { useMyFamilies } from "./useMyFamilies";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** /families: the E2 sheet as its own page (ninong "Families" tab, links). ?from=<fid> marks the current one. */
export function FamiliesPage() {
  const router = useRouter();
  const params = useSearchParams();
  const q = useMyFamilies();

  const from = params.get("from");
  const families = q.data?.families ?? [];
  const mine = (id: string | null) => !!id && UUID.test(id) && families.some((f) => f.family_id === id);
  const current = mine(from) ? from : mine(lastFamily()) ? lastFamily() : null;

  if (q.data && !q.data.user)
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

  const close = () => router.push(current ? `/f/${current}` : "/");

  return (
    <main className="relative flex min-h-dvh flex-1 flex-col bg-night">
      <Lights on="green" className="opacity-60" />
      <div className="px-5 pt-[66px] font-display text-[24px] font-extrabold text-[#8FB8A0] opacity-70">Wanted: Ninong</div>
      <Sheet open onClose={close} title="Your families">
        <FamilyList currentFid={current} onClose={() => {}} />
      </Sheet>
    </main>
  );
}
