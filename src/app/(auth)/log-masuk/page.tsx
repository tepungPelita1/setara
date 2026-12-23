import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account/login-form";
import { Logo } from "@/components/setara/logo";
import { getRepository } from "@/lib/data";

export const metadata: Metadata = { title: "Log masuk" };

export default function LogMasukPage() {
  return (
    <div className="flex flex-col gap-5">
      {/* Beside the form, not around it: the form paints at once while the session is checked. */}
      <Suspense fallback={null}><RedirectSignedIn /></Suspense>
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo />
        <div>
          <h1 className="type-title">Setara</h1>
          <p className="text-sm text-muted-foreground">Bil rumah, dibahagi sama rata.</p>
        </div>
      </div>
      <LoginForm />
      <p className="text-center text-xs text-muted-foreground">Lupa password? Minta admin rumah set semula.</p>
    </div>
  );
}

async function RedirectSignedIn() {
  const me = await (await getRepository()).me();
  if (me) redirect(me.mustChangePassword ? "/tukar-password" : "/");
  return null;
}
