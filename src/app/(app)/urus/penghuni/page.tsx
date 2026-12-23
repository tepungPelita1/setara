import type { Metadata } from "next";
import { Suspense } from "react";
import { OccupantList } from "@/components/admin-people/occupant-list";
import { SectionSkeleton } from "@/components/admin-people/section-skeleton";
import { requireAdmin } from "@/lib/auth";
import { getRepository } from "@/lib/data";

export const metadata: Metadata = { title: "Penghuni" };

export default function Page() {
  return <Suspense fallback={<SectionSkeleton rows={8} />}><Content /></Suspense>;
}

async function Content() {
  const me = await requireAdmin();
  const repo = await getRepository();
  const [occupants, unpaid, recipient] = await Promise.all([
    repo.listOccupants(), repo.listObligations({ unpaidOnly: true }), repo.getRecipient(),
  ]);
  const people = occupants.map((o) => {
    const owed = unpaid.filter((u) => u.occupantId === o.id);
    return { ...o, owedSen: owed.reduce((sum, u) => sum + u.amountSen, 0), owedBills: owed.length };
  });
  return (
    <div className="flex flex-col gap-4">
      <OccupantList people={people} meId={me.id} recipientId={recipient.occupantId} />
    </div>
  );
}
