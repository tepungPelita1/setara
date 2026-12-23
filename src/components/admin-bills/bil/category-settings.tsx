"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { BillingMonth, Category } from "@/lib/data/types";
import { formatRM } from "@/lib/money";
import { useSheet } from "@/components/setara/use-sheet";
import { CategorySheet } from "./category-sheet";

/** `nextMonth`: the first month from now on that has no bill yet for the category. */
export type CategoryRow = { category: Category; nextMonth: BillingMonth };

export function CategorySettings({ rows }: { rows: CategoryRow[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tetapan kategori</CardTitle>
        <CardDescription>Perubahan hanya kena pada bil yang dicipta selepas ini. Bil sedia ada tak berubah.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col divide-y divide-border">
          {rows.map((row) => <CategoryItem key={row.category.code} {...row} />)}
        </ul>
      </CardContent>
    </Card>
  );
}

function CategoryItem({ category, nextMonth }: CategoryRow) {
  const [open, setOpen] = useSheet();
  return (
    <li className="flex items-center gap-3 py-1.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{category.name}</p>
        <p className="text-xs text-muted-foreground tabular-nums">
          Bil hari {category.billingDay} · akhir hari {category.dueDay} · {category.defaultAmountSen === null ? "jumlah berubah" : formatRM(category.defaultAmountSen)}
        </p>
      </div>
      <Button variant="ghost" size="icon" aria-label={`Ubah tetapan ${category.name}`} onClick={() => setOpen(true)}><Pencil /></Button>
      <CategorySheet category={category} nextMonth={nextMonth} open={open} onOpenChange={setOpen} />
    </li>
  );
}
