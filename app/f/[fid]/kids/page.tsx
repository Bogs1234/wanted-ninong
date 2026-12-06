import { KidsList } from "@/components/family/KidsScreens";

// Host: pick ninongs for small kids. Gated by MemberGate in the layout.
export const instant = false;

export default function KidsPage() {
  return <KidsList />;
}
