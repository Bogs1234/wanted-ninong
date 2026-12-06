"use client";

import { Share, SquarePlus, X } from "lucide-react";
import { useCallback, useSyncExternalStore } from "react";

const DISMISS_KEY = "wn:a2hs-tip-dismissed";
const listeners = new Set<() => void>();

function isIOS() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, so also check for touch.
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isInstalled() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function shouldShow() {
  try {
    if (localStorage.getItem(DISMISS_KEY)) return false;
  } catch {
    /* private mode: just show it */
  }
  return isIOS() && !isInstalled();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * Friendly tip for iPhone users: alerts only work after "Add to Home Screen" (iOS 16.4+).
 * Hidden on Android/desktop, when already installed, and after the user closes it.
 */
export function AddToHomeScreenTip({ forceShow = false }: { forceShow?: boolean }) {
  const visible = useSyncExternalStore(subscribe, shouldShow, () => false);

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
    listeners.forEach((l) => l());
  }, []);

  if (!visible && !forceShow) return null;

  return (
    <div className={`relative rounded-[18px] border-2 border-gold bg-paper p-4 ${forceShow ? "" : "pr-12"}`} role="note">
      <p className="font-display text-[18px] leading-tight font-extrabold text-red-dark">
        Get Huli ka alerts on your iPhone
      </p>
      <p className="mt-1.5 text-[14px] leading-snug text-ink">
        Tap{" "}
        <Share size={16} strokeWidth={2.4} aria-hidden className="inline -mt-1 text-green" />{" "}
        <b className="font-extrabold">Share</b>, then{" "}
        <SquarePlus size={16} strokeWidth={2.4} aria-hidden className="inline -mt-1 text-green" />{" "}
        <b className="font-extrabold">Add to Home Screen</b>. Open the game from there!
      </p>
      {!forceShow && (
      <button
        type="button"
        onClick={dismiss}
        aria-label="Close tip"
        className="absolute top-1.5 right-1.5 flex h-11 w-11 items-center justify-center rounded-full text-muted"
      >
        <X size={20} strokeWidth={2.6} aria-hidden />
      </button>
      )}
    </div>
  );
}
