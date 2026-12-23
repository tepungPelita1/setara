import type { Metadata } from "next";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { AccountCard } from "@/components/account/account-card";
import { InstallCard } from "@/components/account/install-card";
import { ThemeCard } from "@/components/account/theme-card";
import { DetailList, DetailRow } from "@/components/setara/detail-list";
import { OccupantAvatar } from "@/components/setara/occupant-avatar";
import { Screen, ScreenSkeleton } from "@/components/setara/screen";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import type { Occupant } from "@/lib/data";
import { longDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Profil" };

export default function ProfilPage() {
  return <Suspense fallback={<ScreenSkeleton cards={3} />}><Content /></Suspense>;
}

async function Content() {
  const me = await requireUser();
  return (
    <Screen title="Profil">
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <IdentityCard me={me} />
        <ThemeCard />
        <InstallCard />
        <AccountCard username={me.username} />
      </div>
    </Screen>
  );
}

function IdentityCard({ me }: { me: Occupant }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center gap-4">
          <OccupantAvatar occupant={me} className="data-[size=lg]:size-14 **:data-[slot=avatar-fallback]:text-lg" />
          <div className="flex min-w-0 flex-col items-start gap-1">
            <h2 className="type-heading max-w-full break-words">{me.fullName}</h2>
            <p className="max-w-full font-mono text-sm break-all text-muted-foreground">@{me.username}</p>
            {me.isAdmin && <Badge variant="secondary"><ShieldCheck data-icon="inline-start" />Admin</Badge>}
          </div>
        </div>
        <DetailList>
          <DetailRow label="Telefon">{me.phone ?? "Belum diisi"}</DetailRow>
          <DetailRow label="Sertai sejak">{longDate(me.joinedOn)}</DetailRow>
        </DetailList>
      </CardContent>
    </Card>
  );
}
