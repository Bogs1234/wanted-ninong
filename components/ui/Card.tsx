import type { ComponentProps } from "react";

/** White card with the warm 2px border. */
export function Card({ className = "", ...rest }: ComponentProps<"div">) {
  return <div className={`rounded-[20px] border-2 border-line bg-white ${className}`} {...rest} />;
}
