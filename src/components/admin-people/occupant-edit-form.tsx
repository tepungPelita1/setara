"use client";

import { useState } from "react";
import { updateOccupantAction } from "@/app/actions/people";
import { FormAlert } from "@/components/setara/form-alert";
import { SubmitButton } from "@/components/setara/submit-button";
import { useSubmit } from "@/components/setara/use-submit";
import { FieldGroup } from "@/components/ui/field";
import type { Person } from "./person";
import { TextField } from "./text-field";

/** Name, phone and dates. The username is fixed because it is the login. */
export function OccupantEditForm({ person, onSaved }: { person: Person; onSaved: () => void }) {
  const [fullName, setFullName] = useState(person.fullName);
  const [phone, setPhone] = useState(person.phone ?? "");
  const [joinedOn, setJoinedOn] = useState(person.joinedOn);
  const [leftOn, setLeftOn] = useState(person.leftOn ?? "");
  const { pending, failure, submit } = useSubmit();

  const errors = failure?.fieldErrors ?? {};
  const wrongOrder = leftOn && joinedOn && leftOn < joinedOn ? "Tak boleh sebelum tarikh masuk." : undefined;
  const changed = fullName.trim() !== person.fullName || phone.trim() !== (person.phone ?? "")
    || joinedOn !== person.joinedOn || leftOn !== (person.leftOn ?? "");

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (wrongOrder) return;
    submit(() => updateOccupantAction({ id: person.id, fullName, phone, joinedOn, leftOn: leftOn || null }), {
      success: "Perubahan disimpan", onSuccess: onSaved,
    });
  }

  return (
    <form onSubmit={save} noValidate>
      <FieldGroup className="gap-5">
        <TextField label="Nama penuh" value={fullName} onValueChange={setFullName} error={errors.fullName} autoComplete="off" maxLength={100} />
        <TextField label="No. telefon (pilihan)" type="tel" inputMode="tel" value={phone} onValueChange={setPhone} error={errors.phone} autoComplete="off" maxLength={20} />
        <div className="grid items-start gap-5 min-[420px]:grid-cols-2 min-[420px]:gap-3">
          <TextField label="Tarikh masuk" type="date" value={joinedOn} onValueChange={setJoinedOn} error={errors.joinedOn} />
          <TextField label="Tarikh keluar" type="date" value={leftOn} onValueChange={setLeftOn} error={wrongOrder ?? errors.leftOn} />
        </div>
        <p className="text-sm text-muted-foreground">Tarikh keluar hanya untuk rekod. Kosongkan jika masih tinggal di sini.</p>
        <FormAlert message={Object.keys(errors).length > 0 ? null : failure?.error} />
        <SubmitButton type="submit" size="lg" className="w-full" pending={pending} disabled={!changed || !!wrongOrder}>Simpan perubahan</SubmitButton>
      </FieldGroup>
    </form>
  );
}
