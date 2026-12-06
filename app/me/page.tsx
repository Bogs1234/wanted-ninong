import { Suspense } from "react";
import { ProfileScreen } from "@/components/settings/ProfileScreen";
import { LoadingScreen } from "@/components/ui/Screen";

/** Profile: picture / buddy / Santa hat, and a recovery phone for grown-ups (?from=<fid> for Back). */
export default function MePage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <ProfileScreen />
    </Suspense>
  );
}
