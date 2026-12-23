import type { Metadata } from "next";
import { Suspense } from "react";
import { CurrentRecipient } from "@/components/admin-people/current-recipient";
import { RecipientForm } from "@/components/admin-people/recipient-form";
import { SectionSkeleton } from "@/components/admin-people/section-skeleton";
import { requireAdmin } from "@/lib/auth";
import { getRepository } from "@/lib/data";

export const metadata: Metadata = { title: "Penerima" };

export default function Page() {
  return <Suspense fallback={<SectionSkeleton rows={5} />}><Content /></Suspense>;
}

async function Content() {
  await requireAdmin();
  const repo = await getRepository();
  const [recipient, occupants] = await Promise.all([repo.getRecipient(), repo.listOccupants()]);
  const qrUrl = recipient.qrPath ? await repo.signedUrl("house-assets", recipient.qrPath) : null;
  const person = occupants.find((o) => o.id === recipient.occupantId);
  const admins = occupants.filter((o) => o.isAdmin && o.isActive).map(({ id, fullName }) => ({ id, fullName }));
  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start">
      <CurrentRecipient recipient={recipient} person={person} qrUrl={qrUrl} />
      {/* A saved change, by anyone, starts the form over from the new values. */}
      <RecipientForm key={JSON.stringify(recipient)} recipient={recipient} admins={admins} />
    </div>
  );
}
