import { Suspense } from "react";
import { WantedPoster } from "@/components/family/WantedPoster";
import { LoadingScreen } from "@/components/ui/Screen";

// B2. Gated by MemberGate in the layout.
export const instant = false;

export default function WantedPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <WantedPoster />
    </Suspense>
  );
}
