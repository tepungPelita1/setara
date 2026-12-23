"use client";

import { useLayoutEffect, useState } from "react";
import { ChevronRight, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChangePasswordSheet } from "./change-password-sheet";
import { SignOutButton } from "./sign-out-button";

const ROW = "h-12 w-full justify-start rounded-item";

export function AccountCard({ username }: { username: string }) {
  const [changing, setChanging] = useState(false);
  // Next.js keeps this page mounted after leaving it; don't come back to an open sheet.
  useLayoutEffect(() => () => setChanging(false), []);

  return (
    <Card>
      <CardHeader><CardTitle>Akaun</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-1">
        <Button variant="ghost" className={ROW} onClick={() => setChanging(true)}>
          <KeyRound data-icon="inline-start" />
          Tukar password
          <ChevronRight data-icon="inline-end" className="ml-auto" />
        </Button>
        <SignOutButton className={ROW} />
      </CardContent>
      <ChangePasswordSheet open={changing} onOpenChange={setChanging} username={username} />
    </Card>
  );
}
