import { cn } from "@/lib/utils";

/** Placeholder mark until the real logo exists (DESIGN.md, Known Gaps). */
export function Logo({ className }: { className?: string }) {
  return <span className={cn("grid size-14 place-items-center rounded-input bg-primary text-2xl font-bold text-primary-foreground", className)} aria-hidden="true">S</span>;
}
