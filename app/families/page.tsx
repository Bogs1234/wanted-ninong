import { Suspense } from "react";
import { FamiliesPage } from "@/components/families/FamiliesPage";
import { LoadingScreen } from "@/components/ui/Screen";

/** E2 "Your families" as a page (?from=<fid> marks the family you came from). */
export default function Families() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <FamiliesPage />
    </Suspense>
  );
}
