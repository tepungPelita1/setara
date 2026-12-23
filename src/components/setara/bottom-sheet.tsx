"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";

/**
 * The app's one drawer layout: handle, title row with a close button, scrolling body and an
 * optional pinned footer. Keep it mounted and toggle `open` so it can animate out.
 */
export function BottomSheet({ open, onOpenChange, title, description, footer, children }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: ReactNode; footer?: ReactNode; children: ReactNode;
}) {
  return (
    <Drawer open={open} onOpenChange={(next) => onOpenChange(next)} showSwipeHandle>
      <DrawerContent>
        <div className="flex items-start justify-between gap-3 px-5 pt-3 pb-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <DrawerTitle>{title}</DrawerTitle>
            {description && <DrawerDescription>{description}</DrawerDescription>}
          </div>
          <DrawerClose render={<Button variant="ghost" size="icon" className="-mt-2 -mr-2" aria-label="Tutup" />}>
            <X />
          </DrawerClose>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-[max(20px,env(safe-area-inset-bottom))]">{children}</div>
        {footer && <div className="border-t px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">{footer}</div>}
      </DrawerContent>
    </Drawer>
  );
}
