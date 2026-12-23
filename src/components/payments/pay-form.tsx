"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { WifiOff } from "lucide-react";
import { submitPaymentAction } from "@/app/actions/payments";
import { FileField } from "@/components/setara/file-field";
import { FormAlert } from "@/components/setara/form-alert";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SharedReceipt } from "./shared-receipt";
import { SharedReceiptField } from "./shared-receipt-field";
import { useOnline } from "./use-online";

/** Step 2: attach the receipt and report the payment. The picked file survives a failed try. */
export function PayForm({ obligationId, shared }: { obligationId: string; shared: SharedReceipt | null }) {
  const router = useRouter();
  const online = useOnline();
  const { pending, failure, submit, reset } = useSubmit();
  const [file, setFile] = useState<File | null>(null);
  const [replacedPath, setReplacedPath] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const attached = shared && shared.path !== replacedPath ? shared : null;

  function clearErrors() {
    setMissing(false);
    reset();
  }

  function send(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!online) return;
    if (!attached && !file) { setMissing(true); return; }
    const form = new FormData();
    form.set("obligationId", obligationId);
    if (attached) form.set("receiptPath", attached.path);
    else form.set("receipt", file!);
    submit(async () => {
      const result = await submitPaymentAction(form);
      // The bill may have been marked paid elsewhere; re-reading shows its real state.
      if (!result.ok) router.refresh();
      return result;
    }, {
      success: "Bayaran dihantar",
      onSuccess: () => { setFile(null); router.push("/"); },
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>2. Muat naik resit</CardTitle>
        <CardDescription>Selepas pindah wang, lampirkan tangkapan skrin atau PDF resit.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={send} className="flex flex-col gap-4">
          {attached ? (
            <SharedReceiptField receipt={attached} disabled={pending} onReplace={() => { setReplacedPath(attached.path); clearErrors(); }} />
          ) : (
            <div className="flex flex-col items-start gap-2">
              <FileField
                bucket="receipts" label="Resit" description="JPG, PNG, WebP atau PDF, maksimum 5 MB."
                file={file} disabled={pending} error={missing ? "Pilih resit dulu." : undefined}
                onChange={(next) => { setFile(next); clearErrors(); }}
              />
              {shared && <Button variant="ghost" disabled={pending} onClick={() => { setReplacedPath(null); clearErrors(); }}>Guna semula resit yang dikongsi</Button>}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Status akan jadi <b className="font-semibold text-foreground">Dibayar</b> serta-merta dan semua penghuni boleh lihat. Resit hanya untuk anda dan admin.
          </p>
          {!online && (
            <Alert>
              <WifiOff />
              <AlertTitle>Tiada sambungan internet</AlertTitle>
              <AlertDescription>Resit hanya boleh dihantar bila ada sambungan. {(file || attached) && "Fail yang dipilih masih ada di sini."}</AlertDescription>
            </Alert>
          )}
          <FormAlert message={failure?.error} />
          <SubmitButton type="submit" size="lg" className="w-full" pending={pending} disabled={!online}>Hantar resit</SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}
