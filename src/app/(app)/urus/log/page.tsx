import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuditList } from "@/components/admin-people/audit-list";
import { createAuditDescriber } from "@/components/admin-people/audit-text";
import { SectionSkeleton } from "@/components/admin-people/section-skeleton";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { requireAdmin } from "@/lib/auth";
import { getRepository } from "@/lib/data";

export const metadata: Metadata = { title: "Log audit" };

const PAGE_SIZE = 50;
type SearchParams = Pick<PageProps<"/urus/log">, "searchParams">;

export default function Page({ searchParams }: PageProps<"/urus/log">) {
  return <Suspense fallback={<SectionSkeleton />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: SearchParams) {
  await requireAdmin();
  const { sebelum } = await searchParams;
  const beforeId = typeof sebelum === "string" && /^[1-9]\d{0,14}$/.test(sebelum) ? Number(sebelum) : undefined;
  const repo = await getRepository();
  const [found, occupants, categories, bills, payments] = await Promise.all([
    repo.listAudit({ limit: PAGE_SIZE + 1, beforeId }), // one extra row tells whether there is more
    repo.listOccupants(), repo.listCategories(), repo.listBills(), repo.listPayments(),
  ]);
  const entries = found.slice(0, PAGE_SIZE);
  const describe = createAuditDescriber({ occupants, categories, bills, payments });

  return (
    <div className="flex flex-col gap-4">
      {beforeId && <Link href="/urus/log" className={buttonVariants({ variant: "outline", className: "self-start" })}>Kembali ke terbaru</Link>}
      <Card>
        <CardHeader>
          <CardTitle>Log audit</CardTitle>
          <CardDescription>Setiap perubahan direkod. Tidak boleh diubah atau dipadam.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {entries.length > 0 ? <AuditList entries={entries} describe={describe} /> : (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>{beforeId ? "Tiada rekod lebih lama" : "Belum ada rekod"}</EmptyTitle>
                <EmptyDescription>{beforeId ? "Anda dah sampai ke rekod pertama." : "Perubahan pada bil, bayaran dan penghuni akan muncul di sini."}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
          {found.length > PAGE_SIZE && (
            <Link href={`/urus/log?sebelum=${entries[PAGE_SIZE - 1].id}`} className={buttonVariants({ variant: "outline", className: "w-full" })}>Muat lagi</Link>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
