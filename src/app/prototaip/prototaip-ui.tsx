"use client";
// PROTOTYPE ONLY: hand-rolled stand-ins for the shadcn components the real build will use.

import { useEffect, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from "react";
import { Clock, X } from "lucide-react";
import { initials, type Occupant, type Status } from "./prototaip-data";

export const STATUS_LABEL: Record<Status, string> = {
  paid: "Dibayar",
  unpaid: "Belum Bayar",
  overdue: "Lewat",
  pending: "Menunggu jumlah",
};

const STATUS_CLASS: Record<Status, { icon: string; bg: string; fg: string }> = {
  paid: { icon: "text-status-paid", bg: "bg-status-paid-bg", fg: "text-status-paid-fg" },
  unpaid: { icon: "text-status-unpaid", bg: "bg-status-unpaid-bg", fg: "text-status-unpaid-fg" },
  overdue: { icon: "text-status-overdue", bg: "bg-status-overdue-bg", fg: "text-status-overdue-fg" },
  pending: { icon: "text-status-pending", bg: "bg-status-pending-bg", fg: "text-status-pending-fg" },
};

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function StatusIcon({ status, className = "size-5" }: { status: Status; className?: string }) {
  const cls = cx(STATUS_CLASS[status].icon, className);
  if (status === "paid")
    return (
      <svg viewBox="0 0 20 20" className={cls} aria-hidden="true">
        <circle cx="10" cy="10" r="9" fill="currentColor" />
        <path d="M6 10.4l2.6 2.6L14.2 7.4" fill="none" stroke="var(--status-icon-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (status === "unpaid")
    return (
      <svg viewBox="0 0 20 20" className={cls} aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    );
  if (status === "overdue")
    return (
      <svg viewBox="0 0 20 20" className={cls} aria-hidden="true">
        <path d="M10 1.8L19 17.6H1z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M10 7.2v4.6" stroke="var(--status-icon-ink)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="10" cy="14.6" r="1.15" fill="var(--status-icon-ink)" />
      </svg>
    );
  return (
    <svg viewBox="0 0 20 20" className={cls} aria-hidden="true">
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.6 2.4" />
      <circle cx="6.6" cy="10" r="1.2" fill="currentColor" />
      <circle cx="10" cy="10" r="1.2" fill="currentColor" />
      <circle cx="13.4" cy="10" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function LateMarker({ className }: { className?: string }) {
  return (
    <span className={cx("grid size-3.5 place-items-center rounded-full bg-late-marker text-card ring-2 ring-card", className)} aria-hidden="true">
      <Clock className="size-2.5" strokeWidth={3} />
    </span>
  );
}

export function StatusBadge({ status, late }: { status: Status; late?: boolean }) {
  const s = STATUS_CLASS[status];
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full py-0.5 pr-2.5 pl-1.5 text-xs font-medium whitespace-nowrap", s.bg, s.fg)}>
      <StatusIcon status={status} className="size-3.5" />
      {STATUS_LABEL[status]}
      {late && <span className="font-normal">· lewat</span>}
    </span>
  );
}

export function StatusCell({ status, late, label, onClick }: { status: Status; late?: boolean; label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cx(
        "relative inline-grid h-[34px] w-[38px] place-items-center rounded-cell transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
        STATUS_CLASS[status].bg,
      )}
    >
      <StatusIcon status={status} className="size-[18px]" />
      {late && <LateMarker className="absolute -top-1 -right-1" />}
    </button>
  );
}

export function Avatar({ occ, size = 40, me }: { occ: Pick<Occupant, "name" | "color">; size?: number; me?: boolean }) {
  return (
    <span
      className={cx("inline-grid flex-none place-items-center rounded-full font-bold text-white", me && "ring-2 ring-primary ring-offset-2 ring-offset-background")}
      style={{ width: size, height: size, background: occ.color, fontSize: Math.max(10, Math.round(size * 0.34)) }}
      aria-hidden="true"
    >
      {initials(occ.name)}
    </span>
  );
}

export function Card({ children, className, hero }: { children: ReactNode; className?: string; hero?: boolean }) {
  return (
    <section
      className={cx(
        "rounded-card p-5",
        hero ? "bg-primary-soft" : "bg-card shadow-card ring-1 ring-[var(--card-ring)]",
        className,
      )}
    >
      {children}
    </section>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "destructive"; size?: "lg" | "sm" | "icon" };
export function Button({ variant = "secondary", size = "sm", className, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
        size === "lg" && "h-[52px] px-6 text-base",
        size === "sm" && "h-10 px-4 text-sm",
        size === "icon" && "size-11",
        variant === "primary" && "bg-primary text-primary-foreground hover:opacity-90",
        variant === "secondary" && "border border-border bg-card text-foreground hover:bg-accent",
        variant === "ghost" && "text-foreground hover:bg-accent",
        variant === "destructive" && "bg-destructive text-white hover:opacity-90",
        className,
      )}
    />
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-muted-foreground">{hint}</span>}
      {error && <span className="text-xs font-medium text-destructive">{error}</span>}
    </label>
  );
}

export const inputClass =
  "h-12 w-full rounded-input border border-input bg-card px-3.5 text-base text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputClass, props.className)} />;
}

export function MoneyInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex h-12 items-center overflow-hidden rounded-input border border-input bg-card focus-within:ring-2 focus-within:ring-ring">
      <span className="pl-3.5 text-base font-semibold text-muted-foreground">RM</span>
      <input inputMode="decimal" {...props} className="h-full w-full bg-transparent px-2 text-base tabular-nums outline-none" />
    </div>
  );
}

/** Bottom sheet on mobile, centred panel from md up. Stand-in for shadcn Drawer. */
export function Sheet({ open, onClose, title, description, children, footer }: {
  open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Tutup" className="absolute inset-0 animate-[fade_200ms_ease-out] bg-black/40" onClick={onClose} />
      <div className="relative flex max-h-[88dvh] w-full max-w-lg animate-[sheet_250ms_ease-out] flex-col rounded-t-sheet bg-popover text-popover-foreground shadow-sheet md:rounded-card">
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-border md:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3 px-5 pt-3 pb-2">
          <div>
            <h2 className="text-[17px] leading-tight font-[650] tracking-tight">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
          <Button variant="ghost" size="icon" aria-label="Tutup" onClick={onClose} className="-mt-1 -mr-2">
            <X className="size-5" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-5">{children}</div>
        {footer && <div className="border-t border-border px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  );
}

/** Stand-in for shadcn AlertDialog. */
export function Confirm({ open, onClose, title, description, children, actions }: {
  open: boolean; onClose: () => void; title: string; description: string; children?: ReactNode; actions: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Tutup" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-card bg-popover p-5 text-popover-foreground shadow-sheet">
        <h2 className="text-[17px] font-[650]">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        {children && <div className="mt-4">{children}</div>}
        <div className="mt-5 flex justify-end gap-2">{actions}</div>
      </div>
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom))] z-[70] flex justify-center px-4 lg:bottom-8" role="status" aria-live="polite">
      <div className="animate-[sheet_200ms_ease-out] rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sheet">{message}</div>
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="text-[17px] leading-snug font-[650] tracking-tight">{children}</h2>
      {aside && <span className="text-xs text-muted-foreground tabular-nums">{aside}</span>}
    </div>
  );
}

export function Empty({ title, body }: { title: string; body?: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-item bg-muted/60 px-4 py-8 text-center">
      <p className="font-semibold">{title}</p>
      {body && <p className="text-sm text-muted-foreground">{body}</p>}
    </div>
  );
}
