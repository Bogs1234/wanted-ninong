import { Suspense } from "react";
import { KidPicker } from "@/components/family/KidsScreens";
import { LoadingScreen } from "@/components/ui/Screen";

// Host picks ninongs for one kid. Gated by MemberGate in the layout.
export const instant = false;

export default function KidPickerPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <KidPicker />
    </Suspense>
  );
}
