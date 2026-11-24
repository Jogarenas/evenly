import type { ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
export function Select({
  className,
  children,
  ...props
}: ComponentProps<"select">) {
  return (
    <div className="select-wrap">
      <select className={cn("input", className)} {...props}>
        {children}
      </select>
      <ChevronDown size={15} aria-hidden="true" />
    </div>
  );
}
