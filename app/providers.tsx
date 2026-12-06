"use client";

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { showToast, ToastProvider } from "@/components/ui/Toast";
import { friendlyError } from "@/lib/errors";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        // A load that fails gets one friendly toast (offline is already shown by the banner).
        queryCache: new QueryCache({
          onError: (e) => {
            if (typeof navigator !== "undefined" && !navigator.onLine) return;
            showToast(friendlyError(e));
          },
        }),
        defaultOptions: {
          // Refetch when the phone comes back to the app: covers a dropped live connection.
          queries: { refetchOnWindowFocus: true, refetchOnReconnect: true, staleTime: 10_000, retry: 1 },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <OfflineBanner />
        {children}
      </ToastProvider>
    </QueryClientProvider>
  );
}
