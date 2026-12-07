"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

/** Bottom sheet with handle, from design/screens/Families.dc.html. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    panel.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 animate-fade bg-night/55"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        // Children keep their size (no flex-shrink), so a tall list scrolls instead of squishing buttons.
        className="relative flex max-h-[90dvh] w-full max-w-[480px] animate-sheet flex-col gap-3 overflow-y-auto overscroll-contain *:shrink-0 rounded-t-[30px] bg-cream px-5 text-ink pt-2.5 pb-[calc(28px+env(safe-area-inset-bottom))] outline-none"
      >
        <div aria-hidden className="h-[5px] w-12 self-center rounded-full bg-toggle-off" />
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-display text-[24px] leading-tight font-extrabold text-red-dark">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-line bg-white"
          >
            <X size={20} strokeWidth={2.6} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
