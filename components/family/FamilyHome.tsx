"use client";

import { InaanakHome } from "./InaanakHome";
import { useMembership } from "./MemberGate";
import { NinongHome } from "./NinongHome";
import { SpotterHome } from "./SpotterHome";

/** /f/[fid]: the home for my role here. Inaanak -> B1, Ninong -> E3, Relative -> C1. */
export function FamilyHome() {
  const { me } = useMembership();
  if (me.role === "inaanak") return <InaanakHome />;
  if (me.role === "ninong") return <NinongHome />;
  return <SpotterHome />;
}
