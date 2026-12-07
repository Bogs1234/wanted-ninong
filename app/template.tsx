/**
 * Marks where screens go, so each new screen's content slides up and fades in (.page-in in
 * globals.css). Family screens sit one level deeper, in app/f/[fid]/template.tsx; MemberGate's
 * own screens (loading, waiting, private) sit directly here.
 */
export default function RootTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-in flex min-h-dvh flex-1 flex-col">{children}</div>;
}
