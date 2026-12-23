"use client";

import { useId, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { setRecipientAction } from "@/app/actions/people";
import { ConfirmDialog } from "@/components/setara/confirm-dialog";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { FileField } from "@/components/setara/file-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Occupant, Recipient } from "@/lib/data/types";
import { TextField } from "./text-field";

/** Admins come from the server already limited to active ones: nobody else can receive the money. */
export function RecipientForm({ recipient, admins }: { recipient: Recipient; admins: Pick<Occupant, "id" | "fullName">[] }) {
  const id = useId();
  const [occupantId, setOccupantId] = useState(admins.some((a) => a.id === recipient.occupantId) ? recipient.occupantId : null);
  const [accountName, setAccountName] = useState(recipient.accountName ?? "");
  const [bankName, setBankName] = useState(recipient.bankName ?? "");
  const [accountNumber, setAccountNumber] = useState(recipient.accountNumber ?? "");
  const [qr, setQr] = useState<File | null>(null);
  const [checked, setChecked] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const isFirst = !recipient.occupantId;
  const personError = checked && !occupantId ? "Pilih siapa yang terima wang." : undefined;
  // The stored QR and account belong to the current recipient, so a new person needs their own.
  const newPerson = occupantId !== null && occupantId !== recipient.occupantId;
  const needsQr = newPerson || !recipient.qrPath;
  const qrError = checked && !qr && needsQr ? "QR DuitNow penerima ini wajib dimuat naik." : undefined;
  const changed = occupantId !== recipient.occupantId || qr !== null || accountName.trim() !== (recipient.accountName ?? "")
    || bankName.trim() !== (recipient.bankName ?? "") || accountNumber.trim() !== (recipient.accountNumber ?? "");

  function pickPerson(next: string | null) {
    setOccupantId(next);
    const keep = next === recipient.occupantId;
    setAccountName(keep ? recipient.accountName ?? "" : "");
    setBankName(keep ? recipient.bankName ?? "" : "");
    setAccountNumber(keep ? recipient.accountNumber ?? "" : "");
  }
  function review(event: React.FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (occupantId && (qr || !needsQr)) setConfirming(true);
  }
  function save() {
    const form = new FormData();
    form.set("occupantId", occupantId ?? "");
    form.set("accountName", accountName);
    form.set("bankName", bankName);
    form.set("accountNumber", accountNumber);
    if (qr) form.set("qr", qr);
    return setRecipientAction(form);
  }

  return (
    <Card>
      <CardHeader><CardTitle>{isFirst ? "Tetapkan penerima" : "Tukar penerima"}</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={review} noValidate>
          <FieldGroup className="gap-5">
            <Field data-invalid={personError ? true : undefined}>
              <FieldLabel htmlFor={id}>Ketua rumah</FieldLabel>
              <Select items={admins.map((a) => ({ value: a.id, label: a.fullName }))} value={occupantId} onValueChange={pickPerson}>
                <SelectTrigger id={id} className="w-full" aria-invalid={personError ? true : undefined} aria-describedby={`${id}-note`}>
                  <SelectValue placeholder="Pilih admin" />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectGroup>{admins.map((a) => <SelectItem key={a.id} value={a.id}>{a.fullName}</SelectItem>)}</SelectGroup>
                </SelectContent>
              </Select>
              {personError
                ? <FieldError id={`${id}-note`}>{personError}</FieldError>
                : <FieldDescription id={`${id}-note`}>Hanya admin yang aktif boleh dipilih.</FieldDescription>}
            </Field>
            <FileField
              bucket="house-assets" label={needsQr ? "QR DuitNow" : "QR DuitNow baharu (pilihan)"} file={qr} onChange={setQr} error={qrError}
              description={needsQr ? "Gambar JPG, PNG atau WebP." : "Biarkan kosong untuk kekalkan QR sekarang."}
            />
            <TextField label="Nama pemegang akaun (pilihan)" value={accountName} onValueChange={setAccountName} autoComplete="off" maxLength={100} />
            <TextField label="Bank (pilihan)" value={bankName} onValueChange={setBankName} autoComplete="off" maxLength={100} />
            <TextField label="No. akaun (pilihan)" value={accountNumber} onValueChange={setAccountNumber} inputMode="numeric" autoComplete="off" maxLength={100} className="tabular-nums" />
            <Alert>
              <TriangleAlert />
              <AlertDescription>Selepas disimpan, semua penghuni akan membayar ke akaun ini. Semak QR dan nombor akaun dulu.</AlertDescription>
            </Alert>
            <Button type="submit" size="lg" className="w-full" disabled={!changed}>Simpan penerima</Button>
          </FieldGroup>
        </form>
        <ConfirmDialog
          open={confirming} onOpenChange={setConfirming} title="Simpan penerima bayaran?" confirmLabel="Simpan" success="Penerima bayaran disimpan"
          description="Mulai sekarang semua penghuni akan membayar ke akaun ini. Pastikan butiran betul."
          action={save}
        >
          <DetailList>
            <DetailRow label="Ketua rumah">{admins.find((a) => a.id === occupantId)?.fullName}</DetailRow>
            <DetailRow label="QR DuitNow">{qr ? "QR baharu" : "Kekal QR sekarang"}</DetailRow>
            <DetailRow label="Nama akaun">{accountName.trim() || "Tidak diisi"}</DetailRow>
            <DetailRow label="Bank">{bankName.trim() || "Tidak diisi"}</DetailRow>
            <DetailRow label="No. akaun">{accountNumber.trim() || "Tidak diisi"}</DetailRow>
          </DetailList>
        </ConfirmDialog>
      </CardContent>
    </Card>
  );
}
