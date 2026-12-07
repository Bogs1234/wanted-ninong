/**
 * Sits inside the family layout, so MemberGate (and its live updates) stays mounted while
 * each family screen's content slides up and fades in (.page-in in globals.css).
 */
export default function FamilyTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-in flex min-h-dvh flex-1 flex-col">{children}</div>;
}
