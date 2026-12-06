import { MembersScreen } from "@/components/family/MembersScreen";

// Family tab: everyone in the family; host tools to remove a member or a picture. Gated by MemberGate.
export const instant = false;

export default function FamilyTabPage() {
  return <MembersScreen />;
}
