import { Suspense } from "react";
import { Landing } from "@/components/join/Landing";
import { LoadingScreen } from "@/components/ui/Screen";

export default function Home() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Landing />
    </Suspense>
  );
}
