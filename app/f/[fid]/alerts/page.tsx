import { AlertsScreen } from "@/components/family/AlertsScreen";

// "Turn on alerts" for everyone; a ninong also sees his waiting Huli ka (D2). Gated by MemberGate.
export const instant = false;

export default function AlertsPage() {
  return <AlertsScreen />;
}
