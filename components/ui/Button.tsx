import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Color = "red" | "green" | "gold";
type Variant = "primary" | "outline";
type Size = "lg" | "md";

type Common = {
  color?: Color;
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
};

type AsButton = Common & Omit<ComponentProps<"button">, keyof Common> & { href?: undefined };
type AsLink = Common & Omit<ComponentProps<typeof Link>, keyof Common> & { href: string };

const primary: Record<Color, string> = {
  red: "bg-red text-white shadow-btn-red",
  green: "bg-green text-white shadow-btn-green",
  gold: "bg-gold text-ink shadow-btn-gold",
};

const outline: Record<Color, string> = {
  red: "border-[3px] border-red bg-white text-red",
  green: "border-[3px] border-green bg-white text-green",
  gold: "border-[3px] border-gold-dark bg-white text-gold-dark",
};

const sizes: Record<Size, string> = {
  lg: "h-[60px] rounded-[20px] text-[20px]",
  md: "h-[54px] rounded-[18px] text-[17px]",
};

export function buttonClasses({
  color = "red",
  variant = "primary",
  size = "lg",
  fullWidth = false,
  className = "",
}: Pick<Common, "color" | "variant" | "size" | "fullWidth" | "className">) {
  return [
    "inline-flex select-none items-center justify-center gap-2 px-5 font-display font-extrabold leading-none",
    // Press: sinks onto its 3D shadow and squishes a touch (scale is separate from translate in Tailwind v4).
    "transition-[translate,scale,box-shadow] duration-100 ease-out active:scale-[0.98]",
    "disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50",
    variant === "primary"
      ? `${primary[color]} active:translate-y-[3px] active:shadow-none`
      : `${outline[color]} active:translate-y-[1px]`,
    sizes[size],
    fullWidth ? "w-full" : "",
    className,
  ].join(" ");
}

/** Big chunky button. Pass `href` to render a link that looks like a button. */
export function Button(props: AsButton | AsLink) {
  const { color, variant, size, icon, fullWidth, className, children, ...rest } = props;
  const cls = buttonClasses({ color, variant, size, fullWidth, className });
  const content = (
    <>
      {icon}
      <span>{children}</span>
    </>
  );

  if (typeof rest.href === "string") {
    return (
      <Link {...(rest as Omit<AsLink, keyof Common>)} className={cls}>
        {content}
      </Link>
    );
  }
  const { type = "button", ...buttonRest } = rest as Omit<AsButton, keyof Common>;
  return (
    <button type={type} {...buttonRest} className={cls}>
      {content}
    </button>
  );
}
