"use client";

import { WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** Small banner at the top while the phone has no internet. Things catch up when it's back. */
export function OfflineBanner() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <div
      role="status"
      className="sticky top-0 z-[55] flex items-center justify-center gap-2 bg-ink px-4 py-2.5 text-center text-[14px] font-bold text-white"
    >
      <WifiOff size={18} strokeWidth={2.4} aria-hidden className="flex-none" />
      No internet right now. We’ll catch up when you’re back online.
    </div>
  );
}
