import type { Metadata } from "next";
import { Suspense } from "react";
import { JoinFlow } from "@/components/join/JoinFlow";
import { LoadingScreen } from "@/components/ui/Screen";

// Link previews in group chats show only this generic text: never the family name or code.
export const metadata: Metadata = {
  title: "You're invited! · Wanted: Ninong",
  description: "Join your family's Christmas game. No password needed.",
  robots: { index: false },
};

export default function JoinPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <JoinFlow />
    </Suspense>
  );
}
