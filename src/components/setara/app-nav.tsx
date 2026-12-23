"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, House, LayoutGrid, Settings, User, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

const ITEMS: { href: string; label: string; icon: LucideIcon; admin?: boolean }[] = [
  { href: "/", label: "Utama", icon: House },
  { href: "/rumah", label: "Rumah", icon: LayoutGrid },
  { href: "/sejarah", label: "Sejarah", icon: Clock },
  { href: "/profil", label: "Profil", icon: User },
  { href: "/urus", label: "Urus", icon: Settings, admin: true },
];
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Left sidebar from 1024px, bottom tab bar below that. */
export function AppNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const items = ITEMS.filter((i) => !i.admin || isAdmin);
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-60 flex-none flex-col gap-6 border-r bg-card px-4 py-6 lg:flex">
        <div className="flex items-center gap-2.5 px-2"><Logo className="size-9 text-base" /><span className="type-heading">Setara</span></div>
        <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
          {items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
              className={cn("flex h-11 items-center gap-3 rounded-full px-4 text-sm font-semibold transition-colors", FOCUS, active(href) ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent")}>
              <Icon className="size-5" aria-hidden="true" />{label}
            </Link>
          ))}
        </nav>
      </aside>
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto flex h-16 max-w-lg">
          {items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
              className={cn("flex flex-1 flex-col items-center justify-center gap-0.5 rounded-item text-xs transition-colors", FOCUS, active(href) ? "font-bold text-foreground" : "text-muted-foreground")}>
              <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active(href) && "bg-accent")}><Icon className="size-[22px]" aria-hidden="true" /></span>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
