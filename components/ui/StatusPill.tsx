import type { ReactNode } from "react";

export type PosterStatus = "wanted" | "spotted" | "caught";

const styles: Record<PosterStatus, { cls: string; label: string }> = {
  wanted: { cls: "bg-wanted-bg text-wanted-fg", label: "Wanted" },
  spotted: { cls: "bg-spotted-bg text-spotted-fg", label: "Spotted" },
  caught: { cls: "bg-caught-bg text-caught-fg", label: "Caught" },
};

type Props = {
  status: PosterStatus;
  /** Override the text, e.g. "Spotted 15 min ago". */
  children?: ReactNode;
  size?: "sm" | "md";
  className?: string;
};

export function StatusPill({ status, children, size = "sm", className = "" }: Props) {
  const s = styles[status];
  const sz = size === "sm" ? "px-2.5 py-[3px] text-[12px]" : "px-3.5 py-1 text-[15px]";
  return (
    // Keyed on status so it pops again when Wanted turns Spotted or Caught.
    <span key={status} className={`inline-flex animate-pop items-center rounded-full font-extrabold ${sz} ${s.cls} ${className}`}>
      {children ?? s.label}
    </span>
  );
}
