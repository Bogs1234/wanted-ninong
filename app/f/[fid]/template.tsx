/**
 * Sits inside the family layout, so MemberGate (and its live updates) stays mounted while
 * each family screen slides up and fades in on navigation.
 */
export default function FamilyTemplate({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-1 flex-col animate-page">{children}</div>;
}
