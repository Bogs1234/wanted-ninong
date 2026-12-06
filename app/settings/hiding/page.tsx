import { Suspense } from "react";
import { HidingRules } from "@/components/settings/HidingRules";
import { LoadingScreen } from "@/components/ui/Screen";

/** D3 "My hiding rules": applies to all the ninong's families (?from=<fid> for Back). */
export default function HidingRulesPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <HidingRules />
    </Suspense>
  );
}
