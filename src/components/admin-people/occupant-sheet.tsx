"use client";

import { BottomSheet } from "@/components/setara/bottom-sheet";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatRM } from "@/lib/money";
import { Credentials } from "./credentials";
import { OccupantAccess } from "./occupant-access";
import { OccupantEditForm } from "./occupant-edit-form";
import type { Person } from "./person";
import { PersonBadges } from "./person-badges";

/** One occupant: details, access and account status. Turns into the one-time password view after a reset. */
export function OccupantSheet({ open, onOpenChange, person, name, isMe, isRecipient, isLastAdmin, tempPassword, onTempPassword }: {
  open: boolean; onOpenChange: (open: boolean) => void; person: Person | undefined; name: string;
  isMe: boolean; isRecipient: boolean; isLastAdmin: boolean;
  tempPassword: string | null; onTempPassword: (tempPassword: string) => void;
}) {
  const close = () => onOpenChange(false);
  return (
    <BottomSheet
      open={open} onOpenChange={onOpenChange}
      title={tempPassword ? "Password diset semula" : person ? `${person.fullName}${isMe ? " (anda)" : ""}` : "Penghuni"}
      description={tempPassword ? `Beri butiran ini kepada ${name} secara terus.` : person && <span className="font-mono">@{person.username}</span>}
      footer={tempPassword && <Button size="lg" className="w-full" onClick={close}>Selesai</Button>}
    >
      {person && (
        <div key={person.id} className="flex flex-col gap-5">
          {tempPassword ? <Credentials name={name} username={person.username} tempPassword={tempPassword} /> : (
            <>
              <div className="flex items-center gap-3">
                <OccupantAvatar occupant={person} />
                <div className="flex flex-wrap gap-1.5"><PersonBadges person={person} isRecipient={isRecipient} /></div>
              </div>
              <DetailList>
                <DetailRow label="Baki belum dibayar">
                  {person.owedSen > 0 ? `${formatRM(person.owedSen)} · ${person.owedBills} bil` : "Tiada"}
                </DetailRow>
                {person.mustChangePassword && <DetailRow label="Password">Sementara, belum ditukar</DetailRow>}
              </DetailList>
              <OccupantEditForm person={person} onSaved={close} />
              <Separator />
            </>
          )}
          <OccupantAccess
            person={person} name={name} isMe={isMe} isRecipient={isRecipient} isLastAdmin={isLastAdmin}
            hidden={tempPassword !== null} onTempPassword={onTempPassword}
          />
        </div>
      )}
    </BottomSheet>
  );
}
