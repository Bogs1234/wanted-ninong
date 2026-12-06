import type { Metadata } from "next";
import { Suspense } from "react";
import { CreateFlow } from "@/components/join/CreateFlow";
import { LoadingScreen } from "@/components/ui/Screen";

export const metadata: Metadata = { title: "Start a family game · Wanted: Ninong" };

export default function NewFamilyPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <CreateFlow />
    </Suspense>
  );
}
