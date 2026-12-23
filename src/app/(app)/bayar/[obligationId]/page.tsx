import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileQuestion, X } from "lucide-react";
import { buildHistory } from "@/components/payments/history";
import { OwnShareCard } from "@/components/payments/own-share-card";
import { PayForm } from "@/components/payments/pay-form";
import { AmountCard, NoRecipientCard, PaidCard } from "@/components/payments/pay-states";
import { isOwnReceiptPath, type SharedReceipt } from "@/components/payments/shared-receipt";
import { TransferCard } from "@/components/payments/transfer-card";
import { Screen, ScreenSkeleton } from "@/components/setara/screen";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getRepository } from "@/lib/data";
import { monthLabel, todayMYT } from "@/lib/dates";
import { formatRM } from "@/lib/money";
import { shortNames } from "@/lib/occupants";

export const metadata = { title: "Bayar bil" };

type Props = PageProps<"/bayar/[obligationId]">;

export default function PayPage({ params, searchParams }: Props) {
  return <Suspense fallback={<div className="mx-auto w-full max-w-xl"><ScreenSkeleton /></div>}><Content params={params} searchParams={searchParams} /></Suspense>;
}

async function Content({ params, searchParams }: Props) {
  const me = await requireUser();
  const [{ obligationId }, { resit }] = await Promise.all([params, searchParams]);
  const repo = await getRepository();
  const [obligations, categories, occupants, recipient] = await Promise.all([
    repo.listObligations({ occupantId: me.id }), repo.listCategories(), repo.listOccupants(), repo.getRecipient(),
  ]);
  const obligation = obligations.find((o) => o.id === obligationId);
  if (!obligation) notFound();

  const today = todayMYT();
  const { amountSen, status, dueDate, billingMonth, paymentId } = obligation;
  const billName = categories.find((c) => c.code === obligation.categoryCode)?.name ?? "bil";
  const frame = {
    eyebrow: monthLabel(billingMonth),
    className: "mx-auto w-full max-w-xl",
    aside: <Link href="/" aria-label="Tutup" className={buttonVariants({ variant: "ghost", size: "icon" })}><X /></Link>,
  };

  if (status === "paid") {
    const payment = paymentId ? await repo.getPayment(paymentId) : null;
    const [{ entries: [entry] }] = buildHistory([obligation], payment ? [payment] : [], { categories, occupants, meId: me.id });
    return <Screen title={billName} {...frame}><PaidCard entry={entry} today={today} /></Screen>;
  }

  const amount = { amountSen, status, dueDate, today };
  if (recipient.occupantId === me.id) {
    return <Screen title={billName} {...frame}><AmountCard label="Bahagian anda" {...amount} /><OwnShareCard obligationId={obligation.id} bill={`${billName} · ${formatRM(amountSen)}`} name={me.fullName} /></Screen>;
  }

  const wantsShared = isOwnReceiptPath(resit, me.id);
  const [qrUrl, sharedUrl] = await Promise.all([
    recipient.qrPath ? repo.signedUrl("house-assets", recipient.qrPath) : null,
    wantsShared ? repo.signedUrl("receipts", resit) : null,
  ]);
  if (!recipient.occupantId || (!qrUrl && !recipient.accountNumber)) {
    return <Screen title={billName} {...frame}><AmountCard label="Bahagian anda" {...amount} /><NoRecipientCard isAdmin={me.isAdmin} /></Screen>;
  }

  const shared: SharedReceipt | null = wantsShared && sharedUrl ? { path: resit, url: sharedUrl, isPdf: resit.endsWith(".pdf") } : null;
  return (
    <Screen title={`Bayar ${billName}`} {...frame}>
      <AmountCard label="Jumlah perlu dipindah" {...amount} />
      {resit && !shared && (
        <Alert>
          <FileQuestion />
          <AlertDescription>Resit yang dikongsi tak dijumpai. Pilih fail resit di langkah 2.</AlertDescription>
        </Alert>
      )}
      <TransferCard recipient={recipient} recipientName={shortNames(occupants)[recipient.occupantId] ?? "ketua rumah"} qrUrl={qrUrl} amountSen={amountSen} />
      <PayForm obligationId={obligation.id} shared={shared} />
    </Screen>
  );
}
