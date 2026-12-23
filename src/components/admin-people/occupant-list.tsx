"use client";

import { useState } from "react";
import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { useSheet } from "@/components/setara/use-sheet";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRM } from "@/lib/money";
import { shortNames } from "@/lib/occupants";
import { AddOccupant } from "./add-occupant";
import { OccupantSheet } from "./occupant-sheet";
import type { Person } from "./person";
import { PersonBadges } from "./person-badges";

export function OccupantList({ people, meId, recipientId }: { people: Person[]; meId: string; recipientId: string | null }) {
  const [selected, setSelected] = useState<{ id: string; tempPassword: string | null } | null>(null);
  const [open, setOpen] = useSheet();
  const active = people.filter((p) => p.isActive);
  const inactive = people.filter((p) => !p.isActive);
  const person = people.find((p) => p.id === selected?.id);
  const rows = (list: Person[]) => (
    <ul className="-mx-2 flex flex-col">
      {list.map((p) => (
        <li key={p.id}>
          <PersonRow
            person={p} isMe={p.id === meId} isRecipient={p.id === recipientId}
            onOpen={() => { setSelected({ id: p.id, tempPassword: null }); setOpen(true); }}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Penghuni</CardTitle>
          <CardAction className="text-sm text-muted-foreground tabular-nums">{active.length} aktif</CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {rows(active)}
          <AddOccupant />
        </CardContent>
      </Card>
      {inactive.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Tidak aktif</CardTitle>
            <CardDescription>Tak boleh log masuk dan tak dapat bil baharu. Baki lama masih perlu dibayar.</CardDescription>
          </CardHeader>
          <CardContent>{rows(inactive)}</CardContent>
        </Card>
      )}
      <OccupantSheet
        open={open} onOpenChange={setOpen} person={person} name={person ? shortNames(people)[person.id] : ""}
        isMe={person?.id === meId} isRecipient={person?.id === recipientId}
        isLastAdmin={!!person?.isAdmin && person.isActive && active.filter((p) => p.isAdmin).length === 1}
        tempPassword={selected?.tempPassword ?? null}
        onTempPassword={(tempPassword) => person && setSelected({ id: person.id, tempPassword })}
      />
    </>
  );
}

function PersonRow({ person, isMe, isRecipient, onOpen }: { person: Person; isMe: boolean; isRecipient: boolean; onOpen: () => void }) {
  return (
    <button
      type="button" onClick={onOpen}
      className="flex min-h-14 w-full items-center gap-3 rounded-item px-2 py-2 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      <OccupantAvatar occupant={person} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="line-clamp-2 text-sm font-semibold break-words">{person.fullName}{isMe && " (anda)"}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-mono text-xs break-all text-muted-foreground">@{person.username}</span>
          <PersonBadges person={person} isRecipient={isRecipient} />
        </span>
      </span>
      {person.owedSen > 0 ? (
        <span className="flex shrink-0 flex-col items-end">
          <span className="text-sm font-semibold tabular-nums">{formatRM(person.owedSen)}</span>
          <span className="text-xs text-muted-foreground">belum dibayar</span>
        </span>
      ) : <span className="shrink-0 text-xs text-muted-foreground">Tiada baki</span>}
    </button>
  );
}
