import type { ReactNode } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Page frame: title row, then cards with the standard 16px gap. */
export function Screen({ title, eyebrow, aside, children, className }: {
  title: string; eyebrow?: string; aside?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <header className="flex min-h-11 items-center justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && <p className="text-xs text-muted-foreground">{eyebrow}</p>}
          <h1 className="type-title truncate">{title}</h1>
        </div>
        {aside}
      </header>
      {children}
    </div>
  );
}

/** Suspense fallback shaped like a screen with `cards` cards. */
export function ScreenSkeleton({ cards = 2 }: { cards?: number }) {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Sedang dimuatkan">
      <div className="flex min-h-11 items-center"><Skeleton className="h-7 w-40" /></div>
      {Array.from({ length: cards }, (_, i) => (
        <Card key={i}>
          <CardHeader><Skeleton className="h-5 w-32" /></CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Skeleton className="h-12 w-full rounded-item" />
            <Skeleton className="h-12 w-full rounded-item" />
            <Skeleton className="h-12 w-full rounded-item" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
