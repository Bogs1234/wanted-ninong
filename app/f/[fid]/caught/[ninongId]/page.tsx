import { Suspense } from "react";
import { CaughtScreen } from "@/components/family/CaughtScreen";
import { LoadingScreen } from "@/components/ui/Screen";

// B4. Gated by MemberGate in the layout.
export const instant = false;

export default function CaughtPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <CaughtScreen />
    </Suspense>
  );
}
