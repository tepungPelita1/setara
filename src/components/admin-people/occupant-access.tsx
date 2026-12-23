"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { KeyRound, ShieldCheck, ShieldOff, UserCheck, UserX, type LucideIcon } from "lucide-react";
import { resetPasswordAction, setOccupantActiveAction, setOccupantAdminAction } from "@/app/actions/people";
import { ConfirmDialog } from "@/components/setara/confirm-dialog";
import { Button } from "@/components/ui/button";
import { formatRM } from "@/lib/money";
import type { Person } from "./person";

type Change = "reset" | "grant" | "revoke" | "deactivate" | "reactivate";
const LINK = "font-semibold text-foreground underline underline-offset-4";

/**
 * Password, admin rights and account status, each behind a confirmation. `hidden` keeps the
 * dialogs mounted, so the reset dialog can close properly while the new password is shown.
 */
export function OccupantAccess({ person, name, isMe, isRecipient, isLastAdmin, hidden, onTempPassword }: {
  person: Person; name: string; isMe: boolean; isRecipient: boolean; isLastAdmin: boolean;
  hidden: boolean; onTempPassword: (tempPassword: string) => void;
}) {
  const [asking, setAsking] = useState<Change | null>(null);
  const dialog = (change: Change) => ({ open: asking === change, onOpenChange: (open: boolean) => setAsking(open ? change : null) });

  const changeRecipient = <><Link href="/urus/penerima" className={LINK}>Tukar penerima</Link> dulu.</>;
  const noRevoke = isRecipient ? <>Penerima bayaran mesti admin. {changeRecipient}</>
    : isLastAdmin ? "Mesti ada sekurang-kurangnya seorang admin aktif. Lantik admin lain dulu." : null;
  const noDeactivate = isMe ? "Anda tak boleh nyahaktif akaun sendiri."
    : isRecipient ? <>{name} ialah penerima bayaran. {changeRecipient}</> : null;
  const debt = person.owedSen > 0 ? `Baki ${formatRM(person.owedSen)} masih perlu dibayar` : "Bil sedia ada masih perlu dibayar";

  return (
    <>
      {!hidden && (
        <section aria-label="Akses akaun" className="flex flex-col gap-3">
          <h3 className="type-heading">Akses akaun</h3>
          {isMe
            ? <p className="text-sm text-muted-foreground">Tukar password anda sendiri di <Link href="/profil" className={LINK}>Profil</Link>.</p>
            : <AccessButton icon={KeyRound} onClick={() => setAsking("reset")}>Set semula password</AccessButton>}
          {person.isAdmin
            ? <AccessButton icon={ShieldOff} blocked={noRevoke} onClick={() => setAsking("revoke")}>Tarik hak admin</AccessButton>
            : <AccessButton icon={ShieldCheck} onClick={() => setAsking("grant")}>Jadikan admin</AccessButton>}
          {person.isActive
            ? <AccessButton icon={UserX} blocked={noDeactivate} onClick={() => setAsking("deactivate")}>Nyahaktif akaun</AccessButton>
            : <AccessButton icon={UserCheck} onClick={() => setAsking("reactivate")}>Aktifkan semula</AccessButton>}
        </section>
      )}

      <ConfirmDialog
        {...dialog("reset")} title={`Set semula password ${name}?`} confirmLabel="Set semula"
        description={`${name} akan dilog keluar dari semua peranti dan wajib tukar password semasa log masuk seterusnya.${person.isActive ? "" : " Akaun ini perlu diaktifkan semula sebelum boleh log masuk."}`}
        action={() => resetPasswordAction(person.id)} onSuccess={(data) => onTempPassword(data.tempPassword)}
      />
      <ConfirmDialog
        {...dialog("grant")} title={`Jadikan ${name} admin?`} confirmLabel="Jadikan admin"
        description={`${name} boleh urus bil, penghuni, penerima dan bayaran, dan boleh lihat resit semua orang.`}
        action={() => setOccupantAdminAction({ id: person.id, isAdmin: true })} success={`${name} kini admin`}
      />
      <ConfirmDialog
        {...dialog("revoke")} title={isMe ? "Tarik hak admin anda sendiri?" : `Tarik hak admin ${name}?`} confirmLabel="Tarik hak admin" destructive
        description={isMe ? "Anda tak boleh buka bahagian Urus lagi. Hanya admin lain boleh pulihkan hak ini." : `${name} tak boleh buka bahagian Urus lagi. Akaun, bil dan sejarah ${name} tidak berubah.`}
        action={() => setOccupantAdminAction({ id: person.id, isAdmin: false })} success={isMe ? "Hak admin anda ditarik" : `Hak admin ${name} ditarik`}
      />
      <ConfirmDialog
        {...dialog("deactivate")} title={`Nyahaktif akaun ${name}?`} confirmLabel="Nyahaktif" destructive
        description={`${name} akan dilog keluar, tak boleh log masuk dan tidak dimasukkan dalam bil baharu. ${debt} dan sejarah disimpan. Akaun boleh diaktifkan semula bila-bila masa.`}
        action={() => setOccupantActiveAction({ id: person.id, isActive: false })} success={`Akaun ${name} dinyahaktifkan`}
      />
      <ConfirmDialog
        {...dialog("reactivate")} title={`Aktifkan semula akaun ${name}?`} confirmLabel="Aktifkan semula"
        description={`${name} boleh log masuk semula dan akan dimasukkan semula dalam bil baharu. Bil yang dah dibahagikan tidak berubah.`}
        action={() => setOccupantActiveAction({ id: person.id, isActive: true })} success={`Akaun ${name} diaktifkan semula`}
      />
    </>
  );
}

/** Disabled with the reason underneath when the change isn't allowed. */
function AccessButton({ icon: Icon, blocked, onClick, children }: { icon: LucideIcon; blocked?: ReactNode; onClick: () => void; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Button variant="outline" className="w-full" disabled={!!blocked} onClick={onClick}><Icon data-icon="inline-start" />{children}</Button>
      {blocked && <p className="text-sm text-muted-foreground">{blocked}</p>}
    </div>
  );
}
