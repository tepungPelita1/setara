"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { receiptUrlAction } from "@/app/actions/payments";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FormAlert } from "./form-alert";

type State = { id: string; url: string | null; isPdf: boolean; error?: string };

/** Loads a receipt on demand. Render it only for the owner or an admin; the server checks too. */
export function ReceiptView({ paymentId }: { paymentId: string }) {
  const [state, setState] = useState<State | null>(null);
  useEffect(() => {
    let current = true;
    receiptUrlAction(paymentId)
      .then((r) => current && setState(r.ok ? { id: paymentId, ...r.data } : { id: paymentId, url: null, isPdf: false, error: r.error }))
      .catch(() => current && setState({ id: paymentId, url: null, isPdf: false, error: "Resit tak dapat dibuka. Semak sambungan internet." }));
    return () => { current = false; };
  }, [paymentId]);

  if (state?.id !== paymentId) return <Skeleton className="aspect-3/4 w-full rounded-item" />;
  if (state.error) return <FormAlert message={state.error} />;
  if (!state.url) return <p className="rounded-item bg-muted px-4 py-3 text-sm text-muted-foreground">Tiada resit. Bayaran ini direkod oleh admin.</p>;
  return (
    <div className="flex flex-col gap-3">
      {!state.isPdf && (
        // eslint-disable-next-line @next/next/no-img-element -- private, short-lived URL; must not go through the image cache
        <img src={state.url} alt="Resit bayaran" className="max-h-[60dvh] w-full rounded-item border bg-muted object-contain" />
      )}
      <a href={state.url} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
        <ExternalLink data-icon="inline-start" />
        {state.isPdf ? "Buka resit PDF" : "Buka saiz penuh"}
      </a>
    </div>
  );
}
