/**
 * A template mounts fresh on every navigation, so each new screen slides up and fades in.
 * (The family screens get their own one in app/f/[fid]/template.tsx.)
 */
export default function RootTemplate({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-1 flex-col animate-page">{children}</div>;
}
