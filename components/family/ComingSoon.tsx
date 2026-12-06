"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { MessageScreen } from "@/components/ui/Screen";

/**
 * Friendly stand-in for screens from later build phases, so a tab never shows a 404.
 * Each one is replaced by the real screen in its phase (docs/tasks.md).
 */
export function ComingSoon({ what }: { what: string }) {
  const router = useRouter();
  return (
    <MessageScreen
      title={`${what} is coming soon!`}
      body="This part of the game opens in a few days. Hang tight!"
      action={
        <Button
          fullWidth
          color="gold"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
        >
          Go back
        </Button>
      }
    />
  );
}
