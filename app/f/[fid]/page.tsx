import { FamilyHome } from "@/components/family/FamilyHome";

// MemberGate (layout) deliberately renders nothing of this page until membership is
// confirmed in the browser, so skip Next's instant-navigation check for this segment.
// Every page under /f/[fid] needs this line.
export const instant = false;

export default function FamilyPage() {
  return <FamilyHome />;
}
