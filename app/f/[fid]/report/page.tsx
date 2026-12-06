import { Suspense } from "react";
import { ReportScreen } from "@/components/family/ReportScreen";
import { LoadingScreen } from "@/components/ui/Screen";

// C2. Gated by MemberGate in the layout. ?ninong=<id> picks him in advance.
export const instant = false;

export default function ReportPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <ReportScreen />
    </Suspense>
  );
}
