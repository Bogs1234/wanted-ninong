"use client";

import { AlignLeft, Camera, Eye, House, Plus, Search, Shield, User, Users } from "lucide-react";
import { BottomNav, type NavItem } from "@/components/ui/BottomNav";
import { BadgeBagIcon } from "@/components/ui/icons";
import { isSpotterRole } from "@/lib/roles";
import { useMembership } from "./MemberGate";

type Four = [NavItem, NavItem, NavItem, NavItem];

/**
 * Bottom nav for the member's role in this family (Main / Spotter / NinongHome designs).
 * The ninong nav also has Sightings (not in the NinongHome design) so he can see the family feed.
 */
export function FamilyNav({ active }: { active?: string }) {
  const { fid, me } = useMembership();
  const f = `/f/${fid}`;

  if (me.role === "ninong") {
    // Everyone can snap a sighting, ninongs too (of the other ninongs). Families lives in the
    // switcher button on the ninong home, and Alerts in the bell at its top right (like the
    // other homes), so the nav has room for the camera button and Me.
    const items: Four = [
      { href: f, label: "Home", icon: House },
      { href: `${f}/sightings`, label: "Sightings", icon: AlignLeft },
      { href: `/settings/hiding?from=${fid}`, label: "Hiding rules", icon: Shield },
      { href: `/me?from=${fid}`, label: "Me", icon: User },
    ];
    return (
      <BottomNav
        items={items}
        active={active ?? f}
        accent="gold"
        action={{ href: `${f}/report`, label: "Snap a sighting", icon: Camera }}
      />
    );
  }

  if (isSpotterRole(me.role)) {
    const items: Four = [
      { href: f, label: "Lookout", icon: Eye },
      { href: `${f}/sightings`, label: "Sightings", icon: AlignLeft },
      { href: `${f}/family`, label: "Family", icon: Users },
      { href: `/me?from=${fid}`, label: "Me", icon: User },
    ];
    return (
      <BottomNav items={items} active={active ?? f} action={{ href: `${f}/report`, label: "Snap a sighting", icon: Camera }} />
    );
  }

  const items: Four = [
    { href: f, label: "Watch List", icon: Search },
    { href: `${f}/sightings`, label: "Sightings", icon: Camera },
    { href: `${f}/family`, label: "Family", icon: Users },
    { href: `${f}/badges`, label: "Badges", icon: BadgeBagIcon },
  ];
  return <BottomNav items={items} active={active ?? f} action={{ href: `${f}/report`, label: "Report a sighting", icon: Plus }} />;
}
