import type { ReactNode } from "react";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

/** Body of the error and not-found pages: icon, heading, one sentence and a way forward. */
export function PageMessage({ icon, title, description, children }: {
  icon: ReactNode; title: string; description: string; children: ReactNode;
}) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon" aria-hidden="true">{icon}</EmptyMedia>
        <EmptyTitle><h1>{title}</h1></EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>{children}</EmptyContent>
    </Empty>
  );
}
