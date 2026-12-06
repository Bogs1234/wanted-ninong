import Link from "next/link";
import type { ComponentType } from "react";

type Icon = ComponentType<{ size?: number; strokeWidth?: number; "aria-hidden"?: boolean }>;

export type NavItem = { href: string; label: string; icon: Icon };

type Four = [NavItem, NavItem, NavItem, NavItem];

type Props = (
  | {
      /** Two tabs on the left, two on the right. */
      items: Four;
      /** Big round red button in the middle. Its label is read out, not shown. */
      action?: NavItem;
    }
  | {
      /** Five tabs in a row, no middle button (the ninong nav). */
      items: [...Four, NavItem];
      action?: never;
    }
) & {
  /** href of the current tab. */
  active?: string;
  /** Colour of the current tab: red (inaanak, relative) or gold (ninong). */
  accent?: "red" | "gold";
  className?: string;
};

function Tab({ item, active, accent }: { item: NavItem; active: boolean; accent: "red" | "gold" }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`press flex min-h-11 min-w-[60px] flex-col whitespace-nowrap items-center gap-0.5 text-[12px] transition-colors duration-200 ${
        active ? `font-extrabold ${accent === "gold" ? "text-gold-dark" : "text-red"}` : "font-bold text-muted"
      }`}
    >
      {/* The nav remounts with each screen, so the current tab's icon hops once on arrival. */}
      <span className={`block ${active ? "animate-hop" : ""}`}>
        <Icon size={24} strokeWidth={2.2} aria-hidden />
      </span>
      {item.label}
    </Link>
  );
}

export function BottomNav({ items, action, active, accent = "red", className = "sticky bottom-0" }: Props) {
  const ActionIcon = action?.icon;
  return (
    <nav
      aria-label="Main"
      className={`z-10 flex h-[calc(84px+env(safe-area-inset-bottom))] items-start justify-around border-t-2 border-line bg-white px-1 pb-[env(safe-area-inset-bottom)] ${
        action ? "pt-2.5" : "pt-3"
      } ${className}`}
    >
      <Tab item={items[0]} active={active === items[0].href} accent={accent} />
      <Tab item={items[1]} active={active === items[1].href} accent={accent} />
      {action && ActionIcon && (
        <Link
          href={action.href}
          aria-label={action.label}
          className="-mt-[34px] flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-[5px] border-cream bg-red text-white shadow-fab animate-beckon press active:translate-y-[2px]"
        >
          <ActionIcon size={30} strokeWidth={2.6} aria-hidden />
        </Link>
      )}
      {items.slice(2).map((item) => (
        <Tab key={item.href} item={item} active={active === item.href} accent={accent} />
      ))}
    </nav>
  );
}
