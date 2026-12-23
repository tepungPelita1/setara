import { MessageCard } from "@/components/payments/pay-states";
import { Screen } from "@/components/setara/screen";

export default function BillNotFound() {
  return (
    <Screen title="Bayar bil" className="mx-auto w-full max-w-xl">
      <MessageCard title="Bil tak dijumpai" body="Pautan ini mungkin dah lama, atau bil ini bukan milik anda." href="/" action="Kembali ke Utama" />
    </Screen>
  );
}
