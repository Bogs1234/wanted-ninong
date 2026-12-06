"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

type ToastApi = { show: (text: string) => void };
const TOAST_EVENT = "wanted-ninong:toast";

/** Show a toast from plain code (no hook). */
export function showToast(text: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: text }));
}
const ToastContext = createContext<ToastApi | null>(null);

/** One short message at a time, top right just under the lights. Read out by screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState<string | null>(null);
  const [n, setN] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((t: string) => {
    setText(t);
    setN((x) => x + 1);
  }, []);

  useEffect(() => {
    if (!text) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setText(null), 3000);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [text, n]);

  // Toasts from outside React (e.g. a failed background load in the query cache).
  useEffect(() => {
    const on = (e: Event) => show((e as CustomEvent<string>).detail);
    window.addEventListener(TOAST_EVENT, on);
    return () => window.removeEventListener(TOAST_EVENT, on);
  }, [show]);

  const api = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)+44px)] right-0 z-[60] flex justify-end pr-4 pl-16"
      >
        {text && (
          <div key={n} className="max-w-[340px] animate-toast rounded-2xl bg-ink px-4 py-3 text-left text-[14px] font-bold text-white shadow-lg">
            {text}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast outside ToastProvider");
  return ctx;
}
