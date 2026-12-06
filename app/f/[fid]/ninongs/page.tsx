import { MyNinongsPicker } from "@/components/family/KidsScreens";

// "Who are your ninongs?" for the signed-in inaanak. Gated by MemberGate in the layout.
export const instant = false;

export default function NinongsPage() {
  return <MyNinongsPicker />;
}
