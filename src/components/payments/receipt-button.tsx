"use client";

import { FileText } from "lucide-react";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { ReceiptView } from "@/components/setara/receipt-view";
import { useSheet } from "@/components/setara/use-sheet";
import { Button } from "@/components/ui/button";

/** Opens the reader's own receipt in a sheet. `description` names the bill. */
export function ReceiptButton({ paymentId, description }: { paymentId: string; description: string }) {
  const [open, setOpen] = useSheet();
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}><FileText data-icon="inline-start" />Lihat resit</Button>
      <BottomSheet open={open} onOpenChange={setOpen} title="Resit" description={description}>
        <ReceiptView paymentId={paymentId} />
      </BottomSheet>
    </>
  );
}
