import { Suspense } from "react";
import { SentScreen } from "@/components/family/SentScreen";
import { LoadingScreen } from "@/components/ui/Screen";

// C3. Gated by MemberGate in the layout. ?s=<sightingId>
export const instant = false;

export default function SentPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <SentScreen />
    </Suspense>
  );
}
