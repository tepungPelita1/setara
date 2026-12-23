"use client";

import { RecordPaymentDialog } from "@/components/setara/record-payment-dialog";
import { useSheet } from "@/components/setara/use-sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** The house head's own share: there is nobody to transfer to, so it is recorded instead. */
export function OwnShareCard({ obligationId, bill, name }: { obligationId: string; bill: string; name: string }) {
  const [open, setOpen] = useSheet();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Anda penerima bayaran rumah ini</CardTitle>
        <CardDescription>Anda tak perlu pindah wang kepada diri sendiri. Rekod sahaja bahagian anda supaya kiraan rumah tepat.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button size="lg" className="w-full" onClick={() => setOpen(true)}>Rekod bayaran saya</Button>
        <RecordPaymentDialog open={open} onOpenChange={setOpen} obligationId={obligationId} bill={bill} name={name} ownShare />
      </CardContent>
    </Card>
  );
}
