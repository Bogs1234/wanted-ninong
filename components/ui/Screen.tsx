import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Lights } from "./Lights";
import { Parol } from "./icons";

/** Cream page with lights, 20px padding, content stacked top to bottom (Role / Profile screens). */
export function CreamScreen({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <main className={`relative flex min-h-dvh flex-1 flex-col bg-cream px-5 pb-7 ${className}`}>
      <Lights on="cream" />
      {children}
    </main>
  );
}

/** Green page with lights and stars (Join screen). */
export function GreenScreen({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <main className={`relative flex min-h-dvh flex-1 flex-col items-center bg-green px-5 pb-7 text-white ${className}`}>
      <Lights on="green" />
      <svg aria-hidden className="pointer-events-none absolute top-10 left-0 h-[300px] w-full opacity-35">
        <g fill="#FFFFFF">
          <circle cx="10%" cy="30" r="3" />
          <circle cx="28%" cy="90" r="2" />
          <circle cx="85%" cy="40" r="3" />
          <circle cx="74%" cy="130" r="2" />
          <circle cx="15%" cy="200" r="2.5" />
          <circle cx="90%" cy="230" r="2" />
          <circle cx="46%" cy="20" r="2" />
        </g>
      </svg>
      {children}
    </main>
  );
}

export function BackButton({ onClick, href }: { onClick?: () => void; href?: string }) {
  const cls =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-line bg-white text-ink";
  const icon = <ChevronLeft size={22} strokeWidth={2.6} aria-hidden />;
  if (href)
    return (
      <Link href={href} aria-label="Back" className={cls}>
        {icon}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} aria-label="Back" className={cls}>
      {icon}
    </button>
  );
}

/**
 * Full-screen "one moment" state. It fades in only after 250ms, so a quick load goes straight
 * from one screen to the next without a green flash in between.
 */
export function LoadingScreen({ text = "One moment..." }: { text?: string }) {
  return (
    <GreenScreen className="justify-center animate-fade [animation-delay:250ms]">
      <Parol width={90} className="animate-pulse motion-reduce:animate-none" />
      <p className="mt-4 font-display text-[20px] font-extrabold" role="status">
        {text}
      </p>
    </GreenScreen>
  );
}

/** Full-screen friendly message with an optional action (not found, declined, errors). */
export function MessageScreen({
  title,
  body,
  action,
}: {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <GreenScreen>
      <Parol width={110} className="mt-[70px]" />
      <h1 className="mt-5 text-center font-display text-[34px] leading-[1.05] font-extrabold">{title}</h1>
      {body && <div className="mt-3 max-w-[320px] text-center text-[16px] leading-snug text-mint">{body}</div>}
      <div className="mt-auto w-full pt-8">{action}</div>
    </GreenScreen>
  );
}
