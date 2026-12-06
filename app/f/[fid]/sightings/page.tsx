import { Suspense } from "react";
import { FeedScreen } from "@/components/family/FeedScreen";
import { LoadingScreen } from "@/components/ui/Screen";

// B3. Gated by MemberGate in the layout. ?ninong=<id> opens with that filter.
export const instant = false;

export default function SightingsPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <FeedScreen />
    </Suspense>
  );
}
