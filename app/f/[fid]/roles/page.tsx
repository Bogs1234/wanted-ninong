import { ChangeRolesScreen } from "@/components/family/ChangeRolesScreen";

// Change my roles + nickname in this family. Gated by MemberGate in the layout.
export const instant = false;

export default function RolesPage() {
  return <ChangeRolesScreen />;
}
