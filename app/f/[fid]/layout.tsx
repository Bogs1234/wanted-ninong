import { Suspense } from "react";
import { MemberGate } from "@/components/family/MemberGate";
import { LoadingScreen } from "@/components/ui/Screen";

/**
 * Everything inside one family. Only approved members get past MemberGate.
 * Every page under here must `export const instant = false` (the gate hides it until membership is known).
 */
export default function FamilyLayout({ children }: LayoutProps<"/f/[fid]">) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <MemberGate>{children}</MemberGate>
    </Suspense>
  );
}
