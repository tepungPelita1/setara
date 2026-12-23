"use client";
// PROTOTYPE ONLY: occupant screens and the cell / pay / receipt sheets.

import { useMemo, useState } from "react";
import { Bell, Copy, FileText, KeyRound, LogOut, Monitor, Moon, Sun, Upload, ChevronRight } from "lucide-react";
import {
  MONTHS, TODAY, dueText, monthLabel, relativeDeadline, rm, shortDate, type Bill, type Status,
} from "./prototaip-data";
import { useMonthBills, useStore, type Theme } from "./prototaip-store";
import {
  Avatar, Button, Card, Confirm, Empty, Field, Input, LateMarker, SectionTitle, Sheet, StatusBadge, StatusCell, StatusIcon,
  STATUS_LABEL, cx, inputClass,
} from "./prototaip-ui";

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

function ScreenTitle({ eyebrow, title, aside }: { eyebrow?: string; title: string; aside?: React.ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-3">
      <div>
        {eyebrow && <p className="text-xs text-muted-foreground">{eyebrow}</p>}
        <h1 className="text-[22px] leading-tight font-[650] tracking-tight">{title}</h1>
      </div>
      {aside}
    </header>
  );
}

function useMonthStats(month: string) {
  const { occupants, obligation } = useStore();
  const bills = useMonthBills(month);
  return useMemo(() => {
    let collected = 0, expected = 0, total = 0, surplus = 0, overdue = 0;
    const paidBy = new Map<string, number>();
    for (const b of bills) {
      if (b.totalSen == null) continue;
      total += b.totalSen;
      const s = obligation(b, occupants[0].id).shareSen!;
      surplus += s * b.occupantCount - b.totalSen;
      for (const o of occupants) {
        const ob = obligation(b, o.id);
        expected += s;
        if (ob.status === "paid") { collected += s; paidBy.set(o.id, (paidBy.get(o.id) ?? 0) + 1); }
        if (ob.status === "overdue") overdue++;
      }
    }
    const billsWithAmount = bills.filter((b) => b.totalSen != null).length;
    const fullyPaid = occupants.filter((o) => (paidBy.get(o.id) ?? 0) === billsWithAmount).length;
    return { bills, collected, expected, total, surplus, overdue, fullyPaid, outstanding: expected - collected };
  }, [bills, occupants, obligation]);
}

export function Matrix({ month }: { month: string }) {
  const { occupants, categories, me, obligation, setSheet } = useStore();
  const bills = useMonthBills(month);
  return (
    <div className="flex flex-col gap-3">
      <table className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            <th scope="col" className="w-[38%] pb-1.5 text-left text-xs font-semibold text-muted-foreground">Penghuni</th>
            {bills.map((b) => (
              <th key={b.id} scope="col" className="pb-1.5 text-center text-xs font-semibold text-muted-foreground">
                {categories.find((c) => c.code === b.code)!.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {occupants.map((o) => (
            <tr key={o.id}>
              <td className="py-[3px]">
                <span className={cx("flex min-w-0 items-center gap-2 text-sm", o.id === me.id && "font-bold")}>
                  <Avatar occ={o} size={24} />
                  <span className="truncate">{o.name}{o.id === me.id && " (anda)"}</span>
                </span>
              </td>
              {bills.map((b) => {
                const ob = obligation(b, o.id);
                const cat = categories.find((c) => c.code === b.code)!;
                return (
                  <td key={b.id} className="py-[3px] text-center">
                    <StatusCell
                      status={ob.status}
                      late={ob.late}
                      label={`${o.name}, ${cat.name}: ${STATUS_LABEL[ob.status]}${ob.late ? " (dibayar lewat)" : ""}`}
                      onClick={() => setSheet({ kind: "cell", billId: b.id, occupantId: o.id })}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="pt-2 text-xs font-semibold text-muted-foreground">Sudah bayar</td>
            {bills.map((b) => (
              <td key={b.id} className="pt-2 text-center text-xs font-semibold text-muted-foreground tabular-nums">
                {b.totalSen == null ? "—" : `${occupants.filter((o) => obligation(b, o.id).status === "paid").length}/${occupants.length}`}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
      <Legend />
    </div>
  );
}

function Legend() {
  const items: Status[] = ["paid", "unpaid", "overdue", "pending"];
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
      {items.map((s) => (
        <span key={s} className="inline-flex items-center gap-1"><StatusIcon status={s} className="size-3.5" />{s === "pending" ? "Menunggu" : STATUS_LABEL[s]}</span>
      ))}
      <span className="inline-flex items-center gap-1"><LateMarker className="ring-0" />Bayar lewat</span>
    </div>
  );
}

function MyBillRow({ bill, onClick }: { bill: Bill; onClick: () => void }) {
  const { categories, obligation, me } = useStore();
  const ob = obligation(bill, me.id);
  const cat = categories.find((c) => c.code === bill.code)!;
  const meta =
    ob.status === "pending" ? "Admin belum isi jumlah" :
    ob.status === "paid" ? `Dibayar ${shortDate(ob.payment!.at)}` :
    dueText(bill.dueDate);
  return (
    <li>
      <button type="button" onClick={onClick} className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-2.5 rounded-item bg-card px-3 py-2.5 text-left transition-colors hover:bg-accent">
        <span role="img" aria-label={STATUS_LABEL[ob.status]}><StatusIcon status={ob.status} className="size-[22px]" /></span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold">{cat.name} <span className="font-normal text-muted-foreground">· {monthLabel(bill.month).split(" ")[0].slice(0, 3)}</span></span>
          <span className={cx("block text-xs", ob.status === "overdue" ? "font-semibold text-status-overdue-fg" : "text-muted-foreground")}>{meta}</span>
        </span>
        <span className={cx("text-right text-sm tabular-nums", ob.status === "pending" ? "font-medium text-muted-foreground" : "font-semibold")}>
          {ob.shareSen == null ? "Menunggu" : rm(ob.shareSen)}
        </span>
      </button>
    </li>
  );
}

// ---------------------------------------------------------------------------
// Utama
// ---------------------------------------------------------------------------

export function UtamaScreen() {
  const { me, bills, obligation, setSheet, setTab, notices, isAdmin, occupants, payments, categories, billName } = useStore();
  const stats = useMonthStats("2026-11");
  const unread = notices.filter((n) => !n.read && (!n.adminOnly || isAdmin)).length;

  const open = bills
    .map((b) => ({ b, ob: obligation(b, me.id) }))
    .filter(({ ob }) => ob.status === "unpaid" || ob.status === "overdue" || (ob.status === "pending"))
    .filter(({ b, ob }) => ob.status !== "pending" || b.month === "2026-11")
    .sort((x, y) => (x.ob.status === "pending" ? 1 : 0) - (y.ob.status === "pending" ? 1 : 0) || x.b.dueDate.localeCompare(y.b.dueDate));
  const payable = open.filter(({ ob }) => ob.status !== "pending");
  const totalOwed = payable.reduce((s, { ob }) => s + (ob.shareSen ?? 0), 0);
  const lateCount = payable.filter(({ ob }) => ob.status === "overdue").length;
  const urgent = payable[0];

  const recent = [...payments].filter((p) => !p.voided).sort((a, b) => (b.at + b.time).localeCompare(a.at + a.time)).slice(0, 5);

  return (
    <div className="flex flex-col gap-4">
      <ScreenTitle
        eyebrow={monthLabel("2026-11")}
        title={`Hai, ${me.name}`}
        aside={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" aria-label={`Notifikasi, ${unread} belum dibaca`} onClick={() => setTab("notifikasi")} className="relative">
              <Bell className="size-5" />
              {unread > 0 && <span className="absolute top-1.5 right-1.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-4 font-bold text-primary-foreground">{unread}</span>}
            </Button>
            <button type="button" onClick={() => setTab("profil")} aria-label="Profil"><Avatar occ={me} size={40} /></button>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 md:items-start">
        <div className="flex flex-col gap-4">
          <Card hero>
            <p className="text-sm text-muted-foreground">Perlu dibayar</p>
            <p className="mt-0.5 text-[40px] leading-[1.05] font-bold tracking-[-0.03em] tabular-nums">{rm(totalOwed)}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {payable.length === 0 ? "Tiada bil tertunggak" : `${payable.length} bil${lateCount ? ` · ${lateCount} lewat` : ""}`}
            </p>
            {open.length > 0 ? (
              <ul className="mt-3.5 flex flex-col gap-2">
                {open.map(({ b }) => (
                  <MyBillRow key={b.id} bill={b} onClick={() => setSheet(obligation(b, me.id).status === "pending" ? { kind: "cell", billId: b.id, occupantId: me.id } : { kind: "pay", billId: b.id })} />
                ))}
              </ul>
            ) : (
              <div className="mt-3.5"><Empty title="Semua bil bulan ini dah dibayar" body="Terima kasih! Tiada apa perlu dibayar sekarang." /></div>
            )}
            {urgent && (
              <Button variant="primary" size="lg" className="mt-3.5 w-full" onClick={() => setSheet({ kind: "pay", billId: urgent.b.id })}>
                Bayar {categories.find((c) => c.code === urgent.b.code)!.name} · {rm(urgent.ob.shareSen!)}
              </Button>
            )}
          </Card>

          <Card className="hidden md:block">
            <RecentActivity recent={recent} occupants={occupants} billName={billName} bills={bills} />
          </Card>
        </div>

        <Card className="flex flex-col gap-3">
          <SectionTitle aside={`${rm(stats.collected)} / ${rm(stats.expected)}`}>Rumah · November</SectionTitle>
          <Matrix month="2026-11" />
          <Button variant="secondary" className="self-start" onClick={() => setTab("rumah")}>Lihat semua bil <ChevronRight className="size-4" /></Button>
        </Card>

        <Card className="md:hidden">
          <RecentActivity recent={recent} occupants={occupants} billName={billName} bills={bills} />
        </Card>
      </div>
    </div>
  );
}

function RecentActivity({ recent, occupants, bills, billName }: {
  recent: ReturnType<typeof useStore>["payments"]; occupants: ReturnType<typeof useStore>["occupants"];
  bills: Bill[]; billName: (b: Bill) => string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <SectionTitle>Aktiviti terkini</SectionTitle>
      <ul className="flex flex-col gap-2.5">
        {recent.map((p) => {
          const o = occupants.find((x) => x.id === p.occupantId)!;
          const b = bills.find((x) => x.id === p.billId)!;
          return (
            <li key={p.id} className="flex items-center gap-3">
              <Avatar occ={o} size={32} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm"><span className="font-semibold">{o.name}</span> bayar {billName(b)}</p>
                <p className="text-xs text-muted-foreground tabular-nums">{shortDate(p.at)}, {p.time}{p.recordedBy && " · direkod admin"}</p>
              </div>
              <StatusIcon status="paid" className="size-4" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Rumah
// ---------------------------------------------------------------------------

export function MonthPicker({ value, onChange }: { value: string; onChange: (m: string) => void }) {
  return (
    <select aria-label="Pilih bulan" value={value} onChange={(e) => onChange(e.target.value)} className="h-10 rounded-full border border-input bg-card pr-2 pl-3.5 text-sm font-semibold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {MONTHS.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
    </select>
  );
}

export function RumahScreen() {
  const { month, setMonth, categories, occupants, obligation, toast } = useStore();
  const stats = useMonthStats(month);
  return (
    <div className="flex flex-col gap-4">
      <ScreenTitle title="Rumah" aside={<MonthPicker value={month} onChange={setMonth} />} />

      <Card>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat k="Dikutip" v={rm(stats.collected)} sub={`daripada ${rm(stats.expected)}`} />
          <Stat k="Tertunggak" v={rm(stats.outstanding)} sub={stats.overdue ? `${stats.overdue} lewat` : "tiada lewat"} bad={stats.overdue > 0} />
          <Stat k="Lunas semua" v={`${stats.fullyPaid}/${occupants.length}`} sub="penghuni" />
          <Stat k="Lebihan" v={rm(stats.surplus)} sub="masuk akaun rumah" />
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr] lg:items-start">
        <Card className="flex flex-col gap-3">
          <SectionTitle>Status semua penghuni</SectionTitle>
          <Matrix month={month} />
        </Card>

        <div className="flex flex-col gap-3">
          {stats.bills.map((b) => {
            const cat = categories.find((c) => c.code === b.code)!;
            const s = b.totalSen == null ? null : obligation(b, occupants[0].id).shareSen!;
            const paid = occupants.filter((o) => obligation(b, o.id).status === "paid").length;
            const surplus = s == null ? 0 : s * b.occupantCount - b.totalSen!;
            return (
              <Card key={b.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[17px] font-[650]">{cat.name}</h3>
                    <p className="text-xs text-muted-foreground">Bil {shortDate(b.billedOn)} · tarikh akhir {shortDate(b.dueDate)}</p>
                  </div>
                  {b.totalSen == null ? <StatusBadge status="pending" /> : <span className="text-sm font-semibold tabular-nums">{paid}/{occupants.length} bayar</span>}
                </div>
                {b.totalSen == null ? (
                  <p className="text-sm text-muted-foreground">Admin akan isi jumlah bila penyata sampai.</p>
                ) : (
                  <>
                    <dl className="grid grid-cols-2 gap-2 text-sm">
                      <div className="rounded-item bg-muted/60 px-3 py-2"><dt className="text-xs text-muted-foreground">Jumlah bil</dt><dd className="font-semibold tabular-nums">{rm(b.totalSen)}</dd></div>
                      <div className="rounded-item bg-muted/60 px-3 py-2"><dt className="text-xs text-muted-foreground">Seorang ({b.occupantCount})</dt><dd className="font-semibold tabular-nums">{rm(s!)}</dd></div>
                    </dl>
                    <div className="h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${paid} daripada ${occupants.length} dah bayar`}>
                      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(paid / occupants.length) * 100}%` }} />
                    </div>
                    {surplus > 0 && <p className="text-xs text-muted-foreground">Lebihan {rm(surplus)} masuk akaun rumah.</p>}
                  </>
                )}
                {b.statement && (
                  <Button variant="secondary" className="self-start" onClick={() => toast(`Membuka ${b.statement} (prototaip)`)}>
                    <FileText className="size-4" /> Lihat penyata
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Stat({ k, v, sub, bad }: { k: string; v: string; sub?: string; bad?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-muted-foreground">{k}</p>
      <p className={cx("text-lg font-bold tracking-tight tabular-nums", bad && "text-status-overdue-fg")}>{v}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sejarah
// ---------------------------------------------------------------------------

export function SejarahScreen() {
  const { me, bills, categories, obligation, setSheet } = useStore();
  const paidThisYear = bills.reduce((s, b) => {
    const ob = obligation(b, me.id);
    return ob.status === "paid" ? s + (ob.shareSen ?? 0) : s;
  }, 0);
  return (
    <div className="flex flex-col gap-4">
      <ScreenTitle title="Sejarah" eyebrow="Bayaran anda" />
      <Card hero>
        <p className="text-sm text-muted-foreground">Jumlah dibayar 2026</p>
        <p className="text-[28px] font-bold tracking-tight tabular-nums">{rm(paidThisYear)}</p>
      </Card>
      {MONTHS.map((m) => (
        <Card key={m} className="flex flex-col gap-3">
          <SectionTitle>{monthLabel(m)}</SectionTitle>
          <ul className="flex flex-col divide-y divide-border">
            {bills.filter((b) => b.month === m).map((b) => {
              const ob = obligation(b, me.id);
              const cat = categories.find((c) => c.code === b.code)!;
              return (
                <li key={b.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <StatusIcon status={ob.status} className="size-[22px]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{cat.name}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {ob.payment ? `${shortDate(ob.payment.at)}, ${ob.payment.time}${ob.late ? " · selepas tarikh akhir" : ""}${ob.payment.recordedBy ? " · direkod admin" : ""}` : STATUS_LABEL[ob.status]}
                    </p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{ob.shareSen == null ? "—" : rm(ob.shareSen)}</span>
                  {ob.payment ? (
                    <Button variant="secondary" className="h-9 px-3" onClick={() => setSheet({ kind: "receipt", paymentId: ob.payment!.id })}>Resit</Button>
                  ) : ob.status !== "pending" ? (
                    <Button variant="secondary" className="h-9 px-3" onClick={() => setSheet({ kind: "pay", billId: b.id })}>Bayar</Button>
                  ) : <span className="w-[62px]" />}
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Profil
// ---------------------------------------------------------------------------

export function ProfilScreen({ theme, setTheme, onLogout }: { theme: Theme; setTheme: (t: Theme) => void; onLogout: () => void }) {
  const { me, isAdmin, toast } = useStore();
  const [pwOpen, setPwOpen] = useState(false);
  const themes: { v: Theme; label: string; icon: typeof Sun }[] = [
    { v: "system", label: "Ikut sistem", icon: Monitor },
    { v: "light", label: "Cerah", icon: Sun },
    { v: "dark", label: "Gelap", icon: Moon },
  ];
  return (
    <div className="flex flex-col gap-4">
      <ScreenTitle title="Profil" />
      <Card className="flex items-center gap-4">
        <Avatar occ={me} size={56} />
        <div className="min-w-0">
          <p className="text-[17px] font-[650]">{me.fullName}</p>
          <p className="font-mono text-sm text-muted-foreground">@{me.username}</p>
          <p className="mt-1 text-xs text-muted-foreground">{isAdmin ? "Admin" : "Penghuni"} · sejak {shortDate(me.joinedOn)} {me.joinedOn.slice(0, 4)}</p>
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <SectionTitle>Tema</SectionTitle>
        <div className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1" role="radiogroup" aria-label="Tema">
          {themes.map(({ v, label, icon: Icon }) => (
            <button key={v} type="button" role="radio" aria-checked={theme === v} onClick={() => setTheme(v)}
              className={cx("flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition-colors", theme === v ? "bg-card shadow-card" : "text-muted-foreground")}>
              <Icon className="size-4" />{label}
            </button>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col gap-2">
        <SectionTitle>Akaun</SectionTitle>
        <button type="button" onClick={() => setPwOpen(true)} className="flex items-center gap-3 rounded-item px-1 py-2.5 text-left hover:bg-accent">
          <KeyRound className="size-5 text-muted-foreground" /><span className="flex-1 font-medium">Tukar password</span><ChevronRight className="size-4 text-muted-foreground" />
        </button>
        <button type="button" onClick={onLogout} className="flex items-center gap-3 rounded-item px-1 py-2.5 text-left text-destructive hover:bg-accent">
          <LogOut className="size-5" /><span className="flex-1 font-medium">Log keluar</span>
        </button>
      </Card>

      <p className="text-center text-xs text-muted-foreground">Lupa password? Minta admin set semula.</p>

      <Sheet open={pwOpen} onClose={() => setPwOpen(false)} title="Tukar password"
        footer={<Button variant="primary" size="lg" className="w-full" onClick={() => { setPwOpen(false); toast("Password ditukar"); }}>Simpan password</Button>}>
        <PasswordFields current />
      </Sheet>
    </div>
  );
}

export function PasswordFields({ current }: { current?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      {current && <Field label="Password semasa"><Input type="password" autoComplete="current-password" /></Field>}
      <Field label="Password baharu" hint="Sekurang-kurangnya 8 aksara."><Input type="password" autoComplete="new-password" /></Field>
      <Field label="Ulang password baharu"><Input type="password" autoComplete="new-password" /></Field>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Notifikasi
// ---------------------------------------------------------------------------

export function NotifikasiScreen() {
  const { notices, isAdmin, actions } = useStore();
  const list = notices.filter((n) => !n.adminOnly || isAdmin);
  return (
    <div className="flex flex-col gap-4">
      <ScreenTitle title="Notifikasi" aside={<Button variant="secondary" onClick={actions.markAllRead}>Tanda semua dibaca</Button>} />
      <Card className="p-2">
        <ul className="flex flex-col">
          {list.map((n) => (
            <li key={n.id} className={cx("flex gap-3 rounded-item px-3 py-3", !n.read && "bg-primary-soft")}>
              <span className={cx("mt-1.5 size-2 flex-none rounded-full", n.read ? "bg-transparent" : "bg-primary")} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className={cx("text-sm", !n.read && "font-semibold")}>{n.title}</p>
                <p className="text-sm text-muted-foreground">{n.body}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{shortDate(n.at)}{n.adminOnly && " · admin"}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sheets
// ---------------------------------------------------------------------------

export function Sheets() {
  const { sheet, setSheet } = useStore();
  const close = () => setSheet(null);
  return (
    <>
      {sheet?.kind === "cell" && <CellSheet billId={sheet.billId} occupantId={sheet.occupantId} onClose={close} />}
      {sheet?.kind === "pay" && <PaySheet billId={sheet.billId} onClose={close} />}
      {sheet?.kind === "receipt" && <ReceiptSheet paymentId={sheet.paymentId} onClose={close} />}
    </>
  );
}

function CellSheet({ billId, occupantId, onClose }: { billId: string; occupantId: string; onClose: () => void }) {
  const { bills, occupants, categories, obligation, me, isAdmin, setSheet, actions, occName } = useStore();
  const [confirm, setConfirm] = useState<null | "reset" | "record">(null);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const b = bills.find((x) => x.id === billId)!;
  const o = occupants.find((x) => x.id === occupantId)!;
  const cat = categories.find((c) => c.code === b.code)!;
  const ob = obligation(b, o.id);
  const isMe = o.id === me.id;
  const canSeeReceipt = isMe || isAdmin;

  const submitConfirm = () => {
    if (!reason.trim()) { setErr("Sebab wajib diisi."); return; }
    if (confirm === "reset") actions.resetPayment(ob.payment!.id, reason.trim());
    else actions.recordOnBehalf(b.id, o.id, reason.trim());
  };

  return (
    <Sheet open onClose={onClose} title={`${o.name}${isMe ? " (anda)" : ""} · ${cat.name}`} description={monthLabel(b.month)}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar occ={o} size={44} />
          <div className="flex-1">
            <p className="text-[22px] font-bold tabular-nums">{ob.shareSen == null ? "—" : rm(ob.shareSen)}</p>
            <p className="text-xs text-muted-foreground">Tarikh akhir {shortDate(b.dueDate)}</p>
          </div>
          <StatusBadge status={ob.status} late={ob.late} />
        </div>

        <dl className="flex flex-col divide-y divide-border rounded-item bg-muted/60 px-4 text-sm">
          {ob.payment ? (
            <>
              <Row k="Dihantar" v={`${shortDate(ob.payment.at)} ${ob.payment.at.slice(0, 4)}, ${ob.payment.time}`} />
              {ob.late && <Row k="Catatan" v="Dibayar selepas tarikh akhir" />}
              <Row k="Oleh" v={ob.payment.recordedBy ? `Admin (${occName(ob.payment.recordedBy)}) bagi pihak ${o.name}` : o.name} />
              {ob.payment.reason && <Row k="Sebab" v={ob.payment.reason} />}
            </>
          ) : ob.status === "pending" ? (
            <Row k="Status" v="Admin belum isi jumlah bil ini." />
          ) : (
            <Row k="Status" v={ob.status === "overdue" ? relativeDeadline(b.dueDate) : `Belum bayar · ${relativeDeadline(b.dueDate).toLowerCase()}`} />
          )}
        </dl>

        {ob.payment && (canSeeReceipt ? (
          <Button variant="secondary" className="self-start" onClick={() => setSheet({ kind: "receipt", paymentId: ob.payment!.id })}>
            <FileText className="size-4" /> {ob.payment.receipt ? "Lihat resit" : "Tiada resit (tunai)"}
          </Button>
        ) : (
          <p className="text-xs text-muted-foreground">Resit hanya boleh dilihat oleh {o.name} dan admin.</p>
        ))}

        {isMe && (ob.status === "unpaid" || ob.status === "overdue") && (
          <Button variant="primary" size="lg" className="w-full" onClick={() => setSheet({ kind: "pay", billId: b.id })}>Bayar {cat.name} · {rm(ob.shareSen!)}</Button>
        )}

        {isAdmin && (
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Tindakan admin</p>
            {ob.payment && <Button variant="secondary" onClick={() => { setConfirm("reset"); setReason(""); setErr(""); }}>Set semula bayaran</Button>}
            {!ob.payment && ob.status !== "pending" && <Button variant="secondary" onClick={() => { setConfirm("record"); setReason(""); setErr(""); }}>Rekod bayaran bagi pihak {o.name}</Button>}
          </div>
        )}
      </div>

      <Confirm
        open={confirm != null}
        onClose={() => setConfirm(null)}
        title={confirm === "reset" ? "Set semula bayaran?" : `Rekod bayaran ${o.name}?`}
        description={confirm === "reset"
          ? `Status ${o.name} untuk ${cat.name} akan kembali ke ${TODAY > b.dueDate ? "Lewat" : "Belum Bayar"}. Rekod asal disimpan dan ${o.name} akan dimaklumkan dengan sebab ini.`
          : `Gunakan untuk bayaran tunai atau bila ${o.name} tak dapat hantar sendiri. Tindakan ini masuk log audit.`}
        actions={<>
          <Button variant="ghost" onClick={() => setConfirm(null)}>Batal</Button>
          <Button variant={confirm === "reset" ? "destructive" : "primary"} onClick={submitConfirm}>{confirm === "reset" ? "Set semula" : "Rekod bayaran"}</Button>
        </>}
      >
        <Field label="Sebab" error={err}>
          <textarea value={reason} onChange={(e) => { setReason(e.target.value); setErr(""); }} rows={3}
            placeholder={confirm === "reset" ? "Contoh: Resit bukan untuk bil ini" : "Contoh: Bayar tunai kepada Amin"}
            className={cx(inputClass, "h-auto py-2.5")} />
        </Field>
      </Confirm>
    </Sheet>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}

function FakeQr() {
  // Deterministic pattern with three finder squares. Decoration only.
  const n = 25;
  const cells: [number, number][] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const inFinder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    if (!inFinder && ((x * 7 + y * 13 + x * y) % 5 < 2)) cells.push([x, y]);
  }
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" fill="#000" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="#000" />
    </g>
  );
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className="size-44 rounded-item bg-white p-2" role="img" aria-label="Kod QR DuitNow (contoh)">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
      {cells.map(([x, y]) => <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" fill="#000" />)}
      {finder(0, 0)}{finder(n - 7, 0)}{finder(0, n - 7)}
    </svg>
  );
}

function PaySheet({ billId, onClose }: { billId: string; onClose: () => void }) {
  const { bills, categories, obligation, me, recipient, occName, actions, toast } = useStore();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const b = bills.find((x) => x.id === billId)!;
  const cat = categories.find((c) => c.code === b.code)!;
  const ob = obligation(b, me.id);

  const pick = (f: File | null) => {
    setErr("");
    if (preview) URL.revokeObjectURL(preview);
    if (!f) { setFile(null); setPreview(null); return; }
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(f.type)) { setErr("Hanya JPG, PNG, WebP atau PDF."); return; }
    if (f.size > 5 * 1024 * 1024) { setErr("Fail melebihi 5 MB."); return; }
    setFile(f);
    setPreview(f.type.startsWith("image/") ? URL.createObjectURL(f) : null);
  };
  const submit = () => {
    if (!file) { setErr("Sila pilih resit dulu."); return; }
    setBusy(true);
    setTimeout(() => actions.submitPayment(b.id, file.name), 700);
  };
  const copy = (t: string) => { navigator.clipboard?.writeText(t.replace(/\s/g, "")).catch(() => {}); toast("Disalin"); };

  if (ob.status === "paid") {
    return <Sheet open onClose={onClose} title={`${cat.name} dah dibayar`}><Empty title="Bil ini dah dibayar" body="Satu bil hanya boleh dihantar sekali." /></Sheet>;
  }

  return (
    <Sheet open onClose={onClose} title={`Bayar ${cat.name}`} description={`${monthLabel(b.month)} · tarikh akhir ${shortDate(b.dueDate)}`}
      footer={
        <Button variant="primary" size="lg" className="w-full" onClick={submit} disabled={busy}>
          {busy ? <><span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" /> Menghantar…</> : "Hantar resit"}
        </Button>
      }>
      <div className="flex flex-col gap-5">
        <div className="rounded-item bg-primary-soft px-4 py-3">
          <p className="text-sm text-muted-foreground">Jumlah perlu dipindah</p>
          <p className="text-[32px] leading-tight font-bold tracking-tight tabular-nums">{rm(ob.shareSen!)}</p>
          {ob.status === "overdue" && <p className="text-xs font-semibold text-status-overdue-fg">{relativeDeadline(b.dueDate)}</p>}
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold">1. Pindah kepada {occName(recipient.occupantId)} (ketua rumah)</p>
          <div className="flex flex-col items-center gap-3 rounded-item border border-border p-4 sm:flex-row sm:items-start">
            <FakeQr />
            <dl className="flex w-full flex-col gap-2 text-sm">
              <CopyRow k="Nama" v={recipient.accountName} />
              <CopyRow k="Bank" v={recipient.bank} />
              <CopyRow k="No. akaun" v={recipient.accountNumber} onCopy={copy} />
              <CopyRow k="Jumlah" v={(ob.shareSen! / 100).toFixed(2)} onCopy={copy} />
            </dl>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold">2. Muat naik resit</p>
          <Field label="Resit (JPG, PNG, WebP atau PDF, maks 5 MB)" error={err}>
            <span className={cx("relative flex min-h-28 flex-col items-center justify-center gap-2 rounded-item border-2 border-dashed px-4 py-5 text-center transition-colors", file ? "border-border" : "border-input hover:bg-accent")}>
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Pratonton resit" className="max-h-48 rounded-cell object-contain" />
              ) : file ? (
                <FileText className="size-8 text-muted-foreground" />
              ) : (
                <Upload className="size-6 text-muted-foreground" />
              )}
              <span className="text-sm font-medium">{file ? file.name : "Tekan untuk pilih fail"}</span>
              {file && <span className="text-xs text-muted-foreground tabular-nums">{(file.size / 1024).toFixed(0)} KB · tekan untuk tukar</span>}
              <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
            </span>
          </Field>
          <p className="text-xs text-muted-foreground">Status akan jadi <b>Dibayar</b> serta-merta dan semua penghuni boleh lihat. Resit hanya untuk anda dan admin.</p>
        </div>
      </div>
    </Sheet>
  );
}

function CopyRow({ k, v, onCopy }: { k: string; v: string; onCopy?: (v: string) => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="flex items-center gap-1 font-semibold tabular-nums">
        {v}
        {onCopy && <button type="button" onClick={() => onCopy(v)} aria-label={`Salin ${k}`} className="grid size-9 place-items-center rounded-full hover:bg-accent"><Copy className="size-4" /></button>}
      </dd>
    </div>
  );
}

function ReceiptSheet({ paymentId, onClose }: { paymentId: string; onClose: () => void }) {
  const { payments, bills, occupants, billName } = useStore();
  const p = payments.find((x) => x.id === paymentId)!;
  const b = bills.find((x) => x.id === p.billId)!;
  const o = occupants.find((x) => x.id === p.occupantId)!;
  return (
    <Sheet open onClose={onClose} title="Resit" description={`${o.name} · ${billName(b)}`}>
      <ReceiptView paymentId={paymentId} />
    </Sheet>
  );
}

/** Receipt image + payment facts, with the admin reset action. Used in the sheet and the laptop side panel. */
export function ReceiptView({ paymentId }: { paymentId: string }) {
  const { payments, bills, occupants, billName, share, occName, recipient, isAdmin, actions } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const p = payments.find((x) => x.id === paymentId)!;
  const b = bills.find((x) => x.id === p.billId)!;
  const o = occupants.find((x) => x.id === p.occupantId)!;
  const late = p.at > b.dueDate;
  return (
    <div className="flex flex-col gap-4">
      {p.voided && (
        <p className="rounded-item bg-status-overdue-bg px-3 py-2 text-sm text-status-overdue-fg">
          Bayaran ini dah diset semula oleh {occName(p.voided.by)} ({shortDate(p.voided.at)}): “{p.voided.reason}”
        </p>
      )}
      {p.receipt ? (
        <div className="mx-auto flex w-full max-w-xs flex-col gap-2 rounded-item border border-border bg-white p-5 font-mono text-xs text-black">
          <p className="text-center text-sm font-bold">DuitNow Transfer</p>
          <p className="text-center text-[22px] font-bold">{rm(share(b)!)}</p>
          <hr className="border-dashed border-black/30" />
          <p>Kepada: {recipient.accountName}</p>
          <p>Daripada: {o.fullName.toUpperCase()}</p>
          <p>Tarikh: {shortDate(p.at)} {p.at.slice(0, 4)}, {p.time}</p>
          <p>Status: Berjaya</p>
          <hr className="border-dashed border-black/30" />
          <p className="text-center text-black/50">{p.receipt} · contoh resit</p>
        </div>
      ) : (
        <Empty title="Tiada resit" body={`Direkod oleh admin (${occName(p.recordedBy ?? "")}): ${p.reason}`} />
      )}

      <dl className="flex flex-col divide-y divide-border rounded-item bg-muted/60 px-4 text-sm">
        <Row k="Penghuni" v={o.name} />
        <Row k="Bil" v={billName(b)} />
        <Row k="Jumlah" v={rm(share(b)!)} />
        <Row k="Dihantar" v={`${shortDate(p.at)}, ${p.time}${late ? " · lewat" : ""}`} />
        {p.recordedBy && <Row k="Oleh" v={`Admin (${occName(p.recordedBy)})`} />}
      </dl>

      {isAdmin && !p.voided && (
        <Button variant="secondary" onClick={() => { setConfirm(true); setReason(""); setErr(""); }}>Set semula bayaran</Button>
      )}
      <p className="text-center text-xs text-muted-foreground">Pautan resit tamat dalam masa singkat. Hanya pemilik dan admin boleh lihat.</p>

      <Confirm open={confirm} onClose={() => setConfirm(false)} title="Set semula bayaran?"
        description={`Status ${o.name} untuk ${billName(b)} akan kembali ke ${TODAY > b.dueDate ? "Lewat" : "Belum Bayar"}. Rekod asal disimpan dan ${o.name} akan dimaklumkan dengan sebab ini.`}
        actions={<>
          <Button variant="ghost" onClick={() => setConfirm(false)}>Batal</Button>
          <Button variant="destructive" onClick={() => {
            if (!reason.trim()) { setErr("Sebab wajib diisi."); return; }
            actions.resetPayment(p.id, reason.trim()); setConfirm(false);
          }}>Set semula</Button>
        </>}>
        <Field label="Sebab" error={err}>
          <textarea value={reason} onChange={(e) => { setReason(e.target.value); setErr(""); }} rows={3}
            placeholder="Contoh: Resit bukan untuk bil ini" className={cx(inputClass, "h-auto py-2.5")} />
        </Field>
      </Confirm>
    </div>
  );
}
