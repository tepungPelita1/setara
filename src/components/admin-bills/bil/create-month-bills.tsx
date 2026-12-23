"use client";

import { Plus } from "lucide-react";
import { createMonthBillsAction } from "@/app/actions/bills";
import { ConfirmDialog } from "@/components/setara/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useSheet } from "@/components/setara/use-sheet";

/** Shown when a category has no bill yet this month, normally because its billing day hasn't come. */
export function CreateMonthBills({ missing }: { missing: string[] }) {
  const [open, setOpen] = useSheet();
  const names = missing.join(", ");
  return (
    <Card>
      <CardHeader>
        <CardTitle>Belum ada bil</CardTitle>
        <CardDescription>{names}. Bil dicipta sendiri pada hari bil, atau jana sekarang kalau perlu awal.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" onClick={() => setOpen(true)}><Plus data-icon="inline-start" />Jana bil bulan ini</Button>
      </CardContent>
      <ConfirmDialog
        open={open} onOpenChange={setOpen} title="Jana bil bulan ini?"
        description={`Bil untuk ${names} akan dicipta sekarang. Bil tetap terus dibahagikan dan penghuni dimaklumkan. Bil yang dah dicipta tak boleh dipadam.`}
        confirmLabel="Jana bil" success="Bil bulan ini dah dicipta" action={() => createMonthBillsAction()}
      />
    </Card>
  );
}
