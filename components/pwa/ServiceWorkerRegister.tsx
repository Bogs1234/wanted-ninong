"use client";

import { useEffect } from "react";

/** Registers public/sw.js once on load. Push subscription happens later, only after the user taps "Turn on alerts". */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        /* Not fatal: the app works without it. */
      });
  }, []);
  return null;
}
