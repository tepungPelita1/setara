import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FirstPasswordForm } from "@/components/account/first-password-form";
import { SignOutButton } from "@/components/account/sign-out-button";
import { Skeleton } from "@/components/ui/skeleton";
import { getRepository } from "@/lib/data";

export const metadata: Metadata = { title: "Tetapkan password" };

export default function TukarPasswordPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="type-title">Tetapkan password baharu</h1>
        <p className="text-sm text-muted-foreground">Gantikan password sementara daripada admin dengan password anda sendiri.</p>
      </div>
      <Suspense fallback={<FormSkeleton />}><Content /></Suspense>
    </div>
  );
}

// Not requireUser(): it sends anyone with a temporary password back to this page.
async function Content() {
  const me = await (await getRepository()).me();
  if (!me) redirect("/log-masuk");
  if (!me.mustChangePassword) redirect("/");
  return (
    <>
      <FirstPasswordForm username={me.username} />
      <SignOutButton className="self-center" />
    </>
  );
}

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-5" role="status" aria-label="Sedang dimuatkan">
      <Skeleton className="h-18 w-full rounded-input" />
      <Skeleton className="h-18 w-full rounded-input" />
      <Skeleton className="h-13 w-full rounded-full" />
    </div>
  );
}
