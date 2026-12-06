"use client";

import { InaanakHome } from "./InaanakHome";
import { useMembership } from "./MemberGate";
import { NinongHome } from "./NinongHome";
import { SpotterHome } from "./SpotterHome";

/**
 * /f/[fid]: the home for my main role here. Inaanak -> B1, Ninong -> E3, Relative / Friend -> C1.
 * A Ninong who is also a Relative or Friend gets the Ninong home (it has the camera button too).
 */
export function FamilyHome() {
  const { me } = useMembership();
  if (me.role === "inaanak") return <InaanakHome />;
  if (me.role === "ninong") return <NinongHome />;
  return <SpotterHome />;
}
