import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Fallback for one admin card. The Urus title and tabs are already on screen. */
export function SectionSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <Card role="status" aria-label="Sedang dimuatkan">
      <CardHeader><Skeleton className="h-5 w-32" /></CardHeader>
      <CardContent className="flex flex-col gap-3">
        {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-12 w-full rounded-item" />)}
      </CardContent>
    </Card>
  );
}
