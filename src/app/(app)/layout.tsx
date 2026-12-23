import { Suspense } from "react";
import { AppNav } from "@/components/setara/app-nav";
import { LiveRefresh } from "@/components/setara/live-refresh";
import { requireUser } from "@/lib/auth";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex-1 lg:flex">
      <Suspense fallback={<div className="hidden w-60 flex-none border-r bg-card lg:block" />}>
        <Nav />
      </Suspense>
      <main className="mx-auto w-full max-w-[1080px] min-w-0 px-[max(16px,env(safe-area-inset-left))] pt-[max(16px,env(safe-area-inset-top))] pb-[calc(96px+env(safe-area-inset-bottom))] lg:px-8 lg:pt-8 lg:pb-12">
        {children}
      </main>
      <LiveRefresh />
    </div>
  );
}

async function Nav() {
  const me = await requireUser();
  return <AppNav isAdmin={me.isAdmin} />;
}
