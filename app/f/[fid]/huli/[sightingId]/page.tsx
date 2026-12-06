import { Suspense } from "react";
import { HuliAlert } from "@/components/family/HuliAlert";
import { LoadingScreen } from "@/components/ui/Screen";

// D2. Gated by MemberGate in the layout. sightingId may be "latest".
export const instant = false;

export default function HuliPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <HuliAlert />
    </Suspense>
  );
}
