import { ApproveScreen } from "@/components/family/ApproveScreen";

// Gated by MemberGate in the layout (see app/f/[fid]/page.tsx).
export const instant = false;

export default function ApprovePage() {
  return <ApproveScreen />;
}
