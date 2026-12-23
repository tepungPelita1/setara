"use client";

import { useId, useState } from "react";
import { Plus } from "lucide-react";
import { createOccupantAction } from "@/app/actions/people";
import { BottomSheet } from "@/components/setara/bottom-sheet";
import { FormAlert } from "@/components/setara/form-alert";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSheet } from "@/components/setara/use-sheet";
import { useSubmit } from "@/components/setara/use-submit";
import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { ERROR_MESSAGES } from "@/lib/data/errors";
import { firstName } from "@/lib/occupants";
import { Credentials } from "./credentials";
import { TextField } from "./text-field";

const EMPTY = { fullName: "", username: "", phone: "", isAdmin: false };

/** "Tambah penghuni" button, its form, and the one-time password that follows. */
export function AddOccupant() {
  const id = useId();
  const [open, setOpen] = useSheet();
  const [values, setValues] = useState(EMPTY);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const { pending, failure, submit, reset } = useSubmit();
  const set = (patch: Partial<typeof EMPTY>) => setValues((v) => ({ ...v, ...patch }));

  const errors = failure?.fieldErrors ?? {};
  const taken = failure?.error === ERROR_MESSAGES.SETARA_USERNAME_TAKEN ? failure.error : undefined;
  const formError = taken || Object.keys(errors).length > 0 ? null : failure?.error;
  const name = firstName(values.fullName);

  function start() {
    setValues(EMPTY);
    setTempPassword(null);
    reset();
    setOpen(true);
  }
  function save(event: React.FormEvent) {
    event.preventDefault();
    submit(() => createOccupantAction(values), { onSuccess: (data) => setTempPassword(data.tempPassword) });
  }

  return (
    <>
      <Button size="lg" className="w-full" onClick={start}><Plus data-icon="inline-start" />Tambah penghuni</Button>
      <BottomSheet
        open={open} onOpenChange={(next) => { if (!pending) setOpen(next); }}
        title={tempPassword ? "Akaun dicipta" : "Tambah penghuni"}
        description={tempPassword ? `Beri butiran ini kepada ${name} secara terus.` : undefined}
        footer={tempPassword ? (
          <Button size="lg" className="w-full" onClick={() => setOpen(false)}>Selesai</Button>
        ) : (
          <div className="flex flex-col gap-3">
            <FormAlert message={formError} />
            <SubmitButton type="submit" form={`${id}-form`} size="lg" className="w-full" pending={pending}>Cipta akaun</SubmitButton>
          </div>
        )}
      >
        {tempPassword ? <Credentials name={name} username={values.username.trim()} tempPassword={tempPassword} /> : (
          <form id={`${id}-form`} onSubmit={save} noValidate>
            <FieldGroup className="gap-5">
              <TextField
                label="Nama penuh" value={values.fullName} onValueChange={(fullName) => set({ fullName })}
                error={errors.fullName} autoComplete="off" maxLength={100}
              />
              <TextField
                label="Username" value={values.username} onValueChange={(v) => set({ username: v.toLowerCase() })}
                error={errors.username ?? taken} description="Untuk log masuk. 3–20 aksara: huruf kecil, nombor, garis bawah (_) atau titik. Tak boleh ditukar kemudian."
                autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" maxLength={20} className="font-mono"
              />
              <TextField
                label="No. telefon (pilihan)" type="tel" inputMode="tel" value={values.phone} onValueChange={(phone) => set({ phone })}
                error={errors.phone} autoComplete="off" maxLength={20}
              />
              <Field orientation="horizontal" className="rounded-item bg-muted/60 px-4 py-3">
                <FieldContent>
                  <FieldLabel htmlFor={`${id}-admin`}>Jadikan admin</FieldLabel>
                  <FieldDescription id={`${id}-admin-note`}>Boleh urus bil, penghuni dan bayaran, dan lihat semua resit.</FieldDescription>
                </FieldContent>
                <Switch id={`${id}-admin`} aria-describedby={`${id}-admin-note`} checked={values.isAdmin} onCheckedChange={(isAdmin) => set({ isAdmin })} />
              </Field>
              <p className="text-sm text-muted-foreground">Password sementara dijana selepas ini. Penghuni wajib menukarnya semasa log masuk pertama.</p>
            </FieldGroup>
          </form>
        )}
      </BottomSheet>
    </>
  );
}
