import { ShieldCheck, UserX, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Person } from "./person";

export function PersonBadges({ person, isRecipient }: { person: Person; isRecipient: boolean }) {
  return (
    <>
      {person.isAdmin && <Badge variant="secondary"><ShieldCheck data-icon="inline-start" />Admin</Badge>}
      {isRecipient && <Badge variant="secondary"><Wallet data-icon="inline-start" />Penerima</Badge>}
      {!person.isActive && <Badge variant="outline"><UserX data-icon="inline-start" />Tidak aktif</Badge>}
    </>
  );
}
