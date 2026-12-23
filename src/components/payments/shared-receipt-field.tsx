import { ExternalLink, FileText } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldTitle } from "@/components/ui/field";
import type { SharedReceipt } from "./shared-receipt";
import { StableImage } from "./stable-image";

/** The receipt that came in through Android's share sheet, shown so the occupant can check it. */
export function SharedReceiptField({ receipt, onReplace, disabled }: { receipt: SharedReceipt; onReplace: () => void; disabled: boolean }) {
  return (
    <Field>
      <FieldTitle>Resit yang anda kongsi</FieldTitle>
      <div className="flex flex-col gap-3 rounded-item border bg-card p-3">
        {receipt.isPdf ? (
          <p className="flex items-center gap-3 text-sm font-semibold"><FileText className="size-6 text-muted-foreground" aria-hidden="true" />Fail PDF dah dilampirkan</p>
        ) : (
          <StableImage key={receipt.path} src={receipt.url} alt="Pratonton resit yang dikongsi" className="max-h-72 min-h-40 w-full rounded-cell bg-muted object-contain" />
        )}
        <div className="flex flex-wrap gap-2">
          <a href={receipt.url} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}><ExternalLink data-icon="inline-start" />Buka resit</a>
          <Button variant="ghost" disabled={disabled} onClick={onReplace}>Guna fail lain</Button>
        </div>
      </div>
    </Field>
  );
}
