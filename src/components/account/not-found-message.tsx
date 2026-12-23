import Link from "next/link";
import { SearchX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageMessage } from "./page-message";

export function NotFoundMessage() {
  return (
    <PageMessage icon={<SearchX />} title="Halaman tidak dijumpai" description="Pautan ini mungkin salah, atau rekodnya tiada dalam Setara.">
      <Link href="/" className={buttonVariants({ size: "lg" })}>Ke Utama</Link>
    </PageMessage>
  );
}
