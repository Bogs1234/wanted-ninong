"use client";

import { useQuery } from "@tanstack/react-query";
import { ShieldCheck, X } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useMyFamilies } from "@/components/families/useMyFamilies";
import { isKid } from "@/lib/families";
import { currentUser } from "@/lib/supabase/session";
import { meUserKey } from "./PhoneCard";

const KEY = "wn:phone-prompt-hidden";
const noop = () => () => {};
const readHidden = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
};

/**
 * Spec §3: once approved, every grown-up (not kids) is asked once to add a phone number.
 * Small card on the spotter / ninong homes; "Not now" hides it on this phone.
 */
export function PhonePrompt({ fid }: { fid: string }) {
  const fams = useMyFamilies();
  const user = useQuery({ queryKey: meUserKey, queryFn: currentUser });
  const stored = useSyncExternalStore(noop, readHidden, () => true);
  const [hidden, setHidden] = useState(false);

  if (stored || hidden || !fams.data || !user.data) return null;
  if (isKid(fams.data.families) || user.data.phone_confirmed_at) return null;

  return (
    <div className="flex items-center gap-3 rounded-[18px] border-2 border-line bg-white px-3 py-2.5">
      <ShieldCheck size={26} strokeWidth={2.3} className="shrink-0 text-green" aria-hidden />
      <Link href={`/me?from=${fid}`} className="min-w-0 flex-1">
        <span className="block font-display text-[16px] leading-[1.1] font-extrabold">Keep your account safe</span>
        <span className="block text-[12px] font-bold text-muted">Add your phone number, in case you get a new phone</span>
      </Link>
      <button
        type="button"
        aria-label="Not now"
        onClick={() => {
          try {
            localStorage.setItem(KEY, "1");
          } catch {}
          setHidden(true);
        }}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted"
      >
        <X size={18} strokeWidth={2.6} aria-hidden />
      </button>
    </div>
  );
}
