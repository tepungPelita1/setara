"use client";
// PROTOTYPE ONLY: admin "Pantau" (monitor) view. Phone: stacked list + sheets. Laptop: list + pinned receipt panel.

import { useMemo, useState, useSyncExternalStore } from "react";
import { ChevronRight, FileText } from "lucide-react";
import { TODAY, dueText, monthShort, rm, shortDate, type Bill, type Occupant, type Payment } from "./prototaip-data";
import { useMonthBills, useStore } from "./prototaip-store";
import { MonthPicker, ReceiptView } from "./prototaip-occupant";
import { Avatar, Button, Card, Confirm, Empty, Field, SectionTitle, Sheet, StatusIcon, cx, inputClass } from "./prototaip-ui";

const LG = "(min-width: 1024px)";
function useIsLaptop() {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(LG); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(LG).matches,
    () => false,
  );
}

type Owed = { b: Bill; shareSen: number; overdue: boolean };

/** Every unpaid obligation across all months, grouped by occupant. */
function useOutstanding() {
  const { occupants, bills, obligation } = useStore();
  return useMemo(() => {
    const rows = occupants.map((o) => {
      const owed: Owed[] = [];
      for (const b of bills) {
        const ob = obligation(b, o.id);
        if (ob.status === "unpaid" || ob.status === "overdue") owed.push({ b, shareSen: ob.shareSen!, overdue: ob.status === "overdue" });
      }
      owed.sort((x, y) => x.b.dueDate.localeCompare(y.b.dueDate));
      return { o, owed, total: owed.reduce((s, x) => s + x.shareSen, 0), overdue: owed.filter((x) => x.overdue).length };
    }).filter((r) => r.owed.length > 0);
    rows.sort((x, y) => y.overdue - x.overdue || y.total - x.total);
    return rows;
  }, [occupants, bills, obligation]);
}

export function Pantau({ goBil }: { goBil: () => void }) {
  const { month, setMonth, payments, bills, setSheet, categories } = useStore();
  const laptop = useIsLaptop();
  const outstanding = useOutstanding();
  const [who, setWho] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const recent = useMemo(
    () => payments.filter((p) => bills.find((b) => b.id === p.billId)?.month === month)
      .sort((a, b) => (b.at + b.time).localeCompare(a.at + a.time)).slice(0, 8),
    [payments, bills, month],
  );
  const selected = picked && recent.some((p) => p.id === picked) ? picked : recent[0]?.id ?? null;
  const openReceipt = (p: Payment) => (laptop ? setPicked(p.id) : setSheet({ kind: "receipt", paymentId: p.id }));

  const owedTotal = outstanding.reduce((s, r) => s + r.total, 0);
  const pending = bills.filter((b) => b.totalSen == null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Hari ini {shortDate(TODAY)}</p>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      <div className="hidden lg:block"><MoneyCard month={month} row /></div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3">
            <SectionTitle aside={<span className="font-semibold text-foreground">{rm(owedTotal)}</span>}>Belum bayar</SectionTitle>
            <p className="-mt-2 text-xs text-muted-foreground">Semua bulan · {outstanding.length} orang</p>
            {outstanding.length === 0 ? <Empty title="Semua dah bayar" body="Tiada bil tertunggak untuk sesiapa." /> : (
              <ul className="flex flex-col gap-2">
                {outstanding.map(({ o, owed, total, overdue }) => (
                  <li key={o.id}>
                    <button type="button" onClick={() => setWho(o.id)}
                      className={cx("flex w-full items-center gap-3 rounded-item px-3 py-2.5 text-left transition-colors hover:bg-accent", overdue ? "bg-status-overdue-bg" : "bg-muted/60")}>
                      <Avatar occ={o} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{o.name}</span>
                        <span className={cx("block truncate text-xs", overdue ? "font-semibold text-status-overdue-fg" : "text-muted-foreground")}>
                          {owed.map((x) => `${categories.find((c) => c.code === x.b.code)!.short}${x.b.month !== "2026-11" ? ` ${monthShort(x.b.month).split(" ")[0]}` : ""}`).join(", ")}
                          {overdue > 0 && ` · ${overdue} lewat`}
                        </span>
                      </span>
                      <span className="text-sm font-semibold tabular-nums">{rm(total)}</span>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="flex flex-col gap-3">
            <SectionTitle aside={monthShort(month)}>Bayaran baru masuk</SectionTitle>
            {recent.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada bayaran bulan ini.</p> : (
              <ul className="flex flex-col gap-1">
                {recent.map((p) => <RecentRow key={p.id} p={p} active={laptop && p.id === selected} onOpen={() => openReceipt(p)} />)}
              </ul>
            )}
          </Card>

          {pending.length > 0 && (
            <Card className="flex flex-col gap-3">
              <SectionTitle>Perlu tindakan</SectionTitle>
              {pending.map((b) => (
                <div key={b.id} className="flex items-center gap-3 rounded-item bg-muted/60 px-3 py-2.5">
                  <StatusIcon status="pending" className="size-[22px]" />
                  <div className="flex-1"><p className="text-sm font-semibold">{categories.find((c) => c.code === b.code)!.name} {monthShort(b.month)}</p><p className="text-xs text-muted-foreground">Menunggu jumlah sejak {shortDate(b.billedOn)}</p></div>
                  <Button variant="primary" className="h-9" onClick={goBil}>Isi jumlah</Button>
                </div>
              ))}
            </Card>
          )}

          <div className="lg:hidden"><MoneyCard month={month} /></div>
        </div>

        {/* Laptop: pinned receipt panel */}
        <aside className="sticky top-8 hidden lg:block" aria-label="Resit dipilih">
          <Card className="flex flex-col gap-3">
            <SectionTitle>Resit</SectionTitle>
            {selected ? <ReceiptView key={selected} paymentId={selected} /> : <p className="text-sm text-muted-foreground">Pilih bayaran untuk lihat resit.</p>}
          </Card>
        </aside>
      </div>

      {who && <OccupantOwedSheet occupantId={who} onClose={() => setWho(null)} />}
    </div>
  );
}

function RecentRow({ p, active, onOpen }: { p: Payment; active: boolean; onOpen: () => void }) {
  const { occupants, bills, billName, share } = useStore();
  const o = occupants.find((x) => x.id === p.occupantId)!;
  const b = bills.find((x) => x.id === p.billId)!;
  const late = p.at > b.dueDate;
  return (
    <li>
      <button type="button" onClick={onOpen} aria-current={active || undefined}
        className={cx("flex w-full items-center gap-3 rounded-item px-2 py-2 text-left transition-colors hover:bg-accent", active && "bg-accent", p.voided && "opacity-60")}>
        <Avatar occ={o} size={32} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm"><b>{o.name}</b> · {billName(b)}</span>
          <span className="block text-xs text-muted-foreground tabular-nums">
            {shortDate(p.at)}, {p.time}{late && " · lewat"}{p.recordedBy && " · direkod admin"}{p.voided && " · diset semula"}
          </span>
        </span>
        <span className="text-sm font-semibold tabular-nums">{rm(share(b)!)}</span>
        <span className="hidden items-center gap-1 text-xs font-semibold sm:inline-flex lg:hidden"><FileText className="size-4" />Resit</span>
        <FileText className="size-4 text-muted-foreground sm:hidden" aria-hidden="true" />
      </button>
    </li>
  );
}

function MoneyCard({ month, row }: { month: string; row?: boolean }) {
  const { occupants, obligation, categories } = useStore();
  const monthBills = useMonthBills(month);
  let total = 0, collected = 0, expected = 0, surplus = 0;
  for (const b of monthBills) {
    if (b.totalSen == null) continue;
    const s = obligation(b, occupants[0].id).shareSen!;
    total += b.totalSen; surplus += s * b.occupantCount - b.totalSen;
    for (const o of occupants) { expected += s; if (obligation(b, o.id).status === "paid") collected += s; }
  }
  const kpis = [
    { k: "Perbelanjaan rumah", v: rm(total) },
    { k: "Dikutip", v: rm(collected) },
    { k: "Tertunggak", v: rm(expected - collected), bad: expected > collected },
    { k: "Lebihan", v: rm(surplus) },
  ];
  return (
    <Card className="flex flex-col gap-4">
      {!row && <SectionTitle aside={monthShort(month)}>Duit rumah</SectionTitle>}
      <div className={cx("grid gap-4", row ? "grid-cols-4" : "grid-cols-2")}>
        {kpis.map(({ k, v, bad }) => (
          <div key={k}><p className="text-xs font-medium text-muted-foreground">{k}</p><p className={cx("text-lg font-bold tracking-tight tabular-nums", bad && "text-status-overdue-fg")}>{v}</p></div>
        ))}
      </div>
      {!row && (
        <div className="flex flex-col gap-2.5">
          {monthBills.map((b) => {
            const paid = occupants.filter((o) => obligation(b, o.id).status === "paid").length;
            return (
              <div key={b.id} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm"><span className="font-semibold">{categories.find((c) => c.code === b.code)!.name}</span>
                  <span className="text-muted-foreground tabular-nums">{b.totalSen == null ? "Menunggu jumlah" : `${paid}/${occupants.length} bayar`}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(paid / occupants.length) * 100}%` }} /></div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function OccupantOwedSheet({ occupantId, onClose }: { occupantId: string; onClose: () => void }) {
  const { occupants, bills, obligation, categories, actions } = useStore();
  const [rec, setRec] = useState<Bill | null>(null);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const o = occupants.find((x) => x.id === occupantId) as Occupant;
  const owed = bills
    .map((b) => ({ b, ob: obligation(b, o.id) }))
    .filter(({ ob }) => ob.status === "unpaid" || ob.status === "overdue")
    .sort((x, y) => x.b.dueDate.localeCompare(y.b.dueDate));
  const total = owed.reduce((s, x) => s + (x.ob.shareSen ?? 0), 0);

  return (
    <Sheet open onClose={onClose} title={o.fullName} description={o.phone ? `Tel: ${o.phone}` : `@${o.username}`}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 rounded-item bg-primary-soft px-4 py-3">
          <Avatar occ={o} size={44} />
          <div><p className="text-sm text-muted-foreground">Belum bayar</p><p className="text-[22px] font-bold tabular-nums">{rm(total)}</p></div>
        </div>
        {owed.length === 0 ? <Empty title={`${o.name} dah bayar semua`} /> : (
          <ul className="flex flex-col gap-2">
            {owed.map(({ b, ob }) => (
              <li key={b.id} className="flex items-center gap-3 rounded-item border border-border px-3 py-2.5">
                <StatusIcon status={ob.status} className="size-[22px]" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{categories.find((c) => c.code === b.code)!.name} <span className="font-normal text-muted-foreground">· {monthShort(b.month).split(" ")[0]}</span></p>
                  <p className={cx("text-xs", ob.status === "overdue" ? "font-semibold text-status-overdue-fg" : "text-muted-foreground")}>{dueText(b.dueDate)}</p>
                </div>
                <span className="text-sm font-semibold tabular-nums">{rm(ob.shareSen!)}</span>
                <Button variant="secondary" className="h-9 px-3" onClick={() => { setRec(b); setReason(""); setErr(""); }}>Rekod</Button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">“Rekod” untuk bayaran tunai atau bila {o.name} tak dapat hantar sendiri. Wajib isi sebab, dan tindakan ini masuk log audit.</p>
      </div>

      <Confirm open={rec != null} onClose={() => setRec(null)}
        title={`Rekod bayaran ${o.name}?`}
        description={rec ? `${categories.find((c) => c.code === rec.code)!.name} ${monthShort(rec.month)} · ${rm(obligation(rec, o.id).shareSen!)}` : ""}
        actions={<>
          <Button variant="ghost" onClick={() => setRec(null)}>Batal</Button>
          <Button variant="primary" onClick={() => {
            if (!reason.trim()) { setErr("Sebab wajib diisi."); return; }
            actions.recordOnBehalf(rec!.id, o.id, reason.trim()); setRec(null);
          }}>Rekod bayaran</Button>
        </>}>
        <Field label="Sebab" error={err}>
          <textarea value={reason} onChange={(e) => { setReason(e.target.value); setErr(""); }} rows={3}
            placeholder="Contoh: Bayar tunai kepada Amin" className={cx(inputClass, "h-auto py-2.5")} />
        </Field>
      </Confirm>
    </Sheet>
  );
}
