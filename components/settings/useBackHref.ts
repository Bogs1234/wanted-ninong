"use client";

import { useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { lastFamily } from "@/lib/families";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const noop = () => () => {};

/**
 * Where "Back" goes from a page outside any family (/me, /settings/hiding): the family in
 * ?from=, else the family opened last on this phone, else the start page. MemberGate still
 * guards that family, so a bad id only ends on its "private" message.
 */
export function useBackHref() {
  const from = useSearchParams().get("from");
  const last = useSyncExternalStore(noop, lastFamily, () => null);
  const fid = from && UUID.test(from) ? from : last && UUID.test(last) ? last : null;
  return { fid, href: fid ? `/f/${fid}` : "/" };
}
