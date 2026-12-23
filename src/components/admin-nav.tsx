"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/urus", label: "Pantau" },
  { href: "/urus/bil", label: "Bil" },
  { href: "/urus/penghuni", label: "Penghuni" },
  { href: "/urus/penerima", label: "Penerima" },
  { href: "/urus/log", label: "Log audit" },
];

/** Pill row for the admin pages. On narrow phones the row itself scrolls, never the page. */
export function AdminNav() {
  const pathname = usePathname();
  const scroller = useRef<HTMLElement>(null);

  // Keep the current pill visible, e.g. when "Log audit" is opened directly on a phone.
  useEffect(() => {
    const row = scroller.current;
    const pill = row?.querySelector<HTMLElement>("[aria-current=page]");
    if (!row || !pill) return;
    const a = row.getBoundingClientRect();
    const b = pill.getBoundingClientRect();
    row.scrollLeft += b.left + b.width / 2 - (a.left + a.width / 2);
  }, [pathname]);

  return (
    <nav ref={scroller} aria-label="Bahagian urus" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0">
      <div className="flex w-max gap-1 rounded-full bg-muted p-1">
        {ITEMS.map(({ href, label }) => {
          const active = href === "/urus" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href} href={href} aria-current={active ? "page" : undefined}
              className={cn(
                // The pill is 36px; ::after extends the touch area to the full 44px row.
                "relative flex h-9 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors outline-none after:absolute after:-inset-y-1 after:inset-x-0 focus-visible:ring-2 focus-visible:ring-ring",
                active ? "bg-card text-foreground shadow-card" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
