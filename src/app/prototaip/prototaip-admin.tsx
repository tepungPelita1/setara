"use client";
// PROTOTYPE ONLY: admin (Urus) screens.

import { useState } from "react";
import { FileText, KeyRound, Pencil, Plus, QrCode, Shield, ShieldCheck, Upload, UserCheck, UserX, Copy } from "lucide-react";
import { TODAY, monthLabel, rm, shortDate, type Bill, type Category, type Occupant } from "./prototaip-data";
import { useMonthBills, useStore } from "./prototaip-store";
import { MonthPicker } from "./prototaip-occupant";
import {
  Avatar, Button, Card, Confirm, Field, Input, MoneyInput, SectionTitle, Sheet, StatusBadge, StatusIcon, cx, inputClass,
} from "./prototaip-ui";

type Sub = "ringkasan" | "penghuni" | "bil" | "penerima" | "log";
const SUBS: { v: Sub; label: string }[] = [
  { v: "ringkasan", label: "Ringkasan" },
  { v: "bil", label: "Bil" },
  { v: "penghuni", label: "Penghuni" },
  { v: "penerima", label: "Penerima" },
  { v: "log", label: "Log audit" },
];

export function UrusScreen() {
  const [sub, setSub] = useState<Sub>("ringkasan");
  return (
    <div className="flex flex-col gap-4">
      <header>
        <p className="text-xs text-muted-foreground">Admin</p>
        <h1 className="text-[22px] leading-tight font-[650] tracking-tight">Urus</h1>
      </header>
      <nav aria-label="Bahagian urus" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
        <div className="flex w-max gap-1 rounded-full bg-muted p-1">
          {SUBS.map((s) => (
            <button key={s.v} type="button" aria-current={sub === s.v ? "page" : undefined} onClick={() => setSub(s.v)}
              className={cx("h-9 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors", sub === s.v ? "bg-card shadow-card" : "text-muted-foreground")}>
              {s.label}
            </button>
          ))}
        </div>
      </nav>
      {sub === "ringkasan" && <Ringkasan goBil={() => setSub("bil")} />}
      {sub === "bil" && <BilAdmin />}
      {sub === "penghuni" && <PenghuniAdmin />}
      {sub === "penerima" && <PenerimaAdmin />}
      {sub === "log" && <LogAdmin />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Ringkasan (PRD §12)
// ---------------------------------------------------------------------------

function Ringkasan({ goBil }: { goBil: () => void }) {
  const { month, setMonth, occupants, obligation, categories, payments, bills, setSheet, billName } = useStore();
  const monthBills = useMonthBills(month);
  let total = 0, collected = 0, expected = 0, surplus = 0;
  const overdue: { b: Bill; o: Occupant }[] = [];
  const paidCount = new Map<string, number>();
  for (const b of monthBills) {
    if (b.totalSen == null) continue;
    const s = obligation(b, occupants[0].id).shareSen!;
    total += b.totalSen; surplus += s * b.occupantCount - b.totalSen;
    for (const o of occupants) {
      const ob = obligation(b, o.id);
      expected += s;
      if (ob.status === "paid") { collected += s; paidCount.set(o.id, (paidCount.get(o.id) ?? 0) + 1); }
      if (ob.status === "overdue") overdue.push({ b, o });
    }
  }
  const withAmount = monthBills.filter((b) => b.totalSen != null).length;
  const fully = occupants.filter((o) => (paidCount.get(o.id) ?? 0) === withAmount).length;
  const pending = monthBills.filter((b) => b.totalSen == null);
  const recent = payments.filter((p) => !p.voided && bills.find((b) => b.id === p.billId)?.month === month)
    .sort((a, b) => (b.at + b.time).localeCompare(a.at + a.time)).slice(0, 6);

  return (
    <>
      <div className="flex justify-end"><MonthPicker value={month} onChange={setMonth} /></div>

      {pending.length > 0 && (
        <Card hero className="flex flex-col gap-3">
          <SectionTitle>Perlu tindakan</SectionTitle>
          {pending.map((b) => (
            <div key={b.id} className="flex items-center gap-3 rounded-item bg-card px-3 py-2.5">
              <StatusIcon status="pending" className="size-[22px]" />
              <div className="flex-1"><p className="text-sm font-semibold">{categories.find((c) => c.code === b.code)!.name}</p><p className="text-xs text-muted-foreground">Menunggu jumlah sejak {shortDate(b.billedOn)}</p></div>
              <Button variant="primary" className="h-9" onClick={goBil}>Isi jumlah</Button>
            </div>
          ))}
        </Card>
      )}

      <Card>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Kpi k="Perbelanjaan rumah" v={rm(total)} />
          <Kpi k="Dikutip" v={rm(collected)} />
          <Kpi k="Tertunggak" v={rm(expected - collected)} bad={overdue.length > 0} />
          <Kpi k="Lebihan" v={rm(surplus)} />
          <Kpi k="Lunas semua" v={`${fully}/${occupants.length}`} />
          <Kpi k="Belum lunas" v={`${occupants.length - fully}`} />
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <SectionTitle>Kutipan setiap bil</SectionTitle>
        {monthBills.map((b) => {
          const cat = categories.find((c) => c.code === b.code)!;
          const paid = occupants.filter((o) => obligation(b, o.id).status === "paid").length;
          return (
            <div key={b.id} className="flex flex-col gap-1.5">
              <div className="flex justify-between text-sm"><span className="font-semibold">{cat.name}</span>
                <span className="text-muted-foreground tabular-nums">{b.totalSen == null ? "Menunggu jumlah" : `${paid}/${occupants.length} · ${rm(paid * obligation(b, occupants[0].id).shareSen!)} / ${rm(b.totalSen)}`}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(paid / occupants.length) * 100}%` }} /></div>
            </div>
          );
        })}
      </Card>

      <Card className="flex flex-col gap-3">
        <SectionTitle aside={`${overdue.length} obligasi`}>Bayaran lewat</SectionTitle>
        {overdue.length === 0 ? <p className="text-sm text-muted-foreground">Tiada bayaran lewat.</p> : (
          <ul className="flex flex-col gap-2">
            {overdue.map(({ b, o }) => (
              <li key={b.id + o.id}>
                <button type="button" onClick={() => setSheet({ kind: "cell", billId: b.id, occupantId: o.id })} className="flex w-full items-center gap-3 rounded-item px-1 py-1.5 text-left hover:bg-accent">
                  <Avatar occ={o} size={32} />
                  <span className="flex-1 text-sm"><b>{o.name}</b> · {categories.find((c) => c.code === b.code)!.name}</span>
                  <StatusBadge status="overdue" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <SectionTitle>Bayaran terkini</SectionTitle>
        <ul className="flex flex-col gap-1">
          {recent.map((p) => {
            const o = occupants.find((x) => x.id === p.occupantId)!;
            const b = bills.find((x) => x.id === p.billId)!;
            return (
              <li key={p.id} className="flex items-center gap-3 py-1.5">
                <Avatar occ={o} size={32} />
                <div className="min-w-0 flex-1"><p className="truncate text-sm"><b>{o.name}</b> · {billName(b)}</p><p className="text-xs text-muted-foreground tabular-nums">{shortDate(p.at)}, {p.time}</p></div>
                <Button variant="secondary" className="h-9 px-3" onClick={() => setSheet({ kind: "receipt", paymentId: p.id })}>Resit</Button>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}

function Kpi({ k, v, bad }: { k: string; v: string; bad?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-muted-foreground">{k}</p>
      <p className={cx("text-lg font-bold tracking-tight tabular-nums", bad && "text-status-overdue-fg")}>{v}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bil: this month's bills + category config
// ---------------------------------------------------------------------------

function BilAdmin() {
  const { categories, occupants, obligation, payments, toast } = useStore();
  const bills = useMonthBills("2026-11");
  const [amountFor, setAmountFor] = useState<Bill | null>(null);
  const [catFor, setCatFor] = useState<Category | null>(null);
  return (
    <>
      <Card className="flex flex-col gap-3">
        <SectionTitle aside={monthLabel("2026-11")}>Bil bulan ini</SectionTitle>
        {bills.map((b) => {
          const cat = categories.find((c) => c.code === b.code)!;
          const locked = payments.some((p) => p.billId === b.id);
          const paid = occupants.filter((o) => obligation(b, o.id).status === "paid").length;
          return (
            <div key={b.id} className="flex flex-col gap-2 rounded-item border border-border p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{cat.name} <span className="text-xs font-normal text-muted-foreground">· {cat.kind === "fixed" ? "tetap" : "berubah"}</span></p>
                  <p className="text-xs text-muted-foreground">Tarikh akhir {shortDate(b.dueDate)}{b.statement && " · penyata dimuat naik"}</p>
                </div>
                {b.totalSen == null ? <StatusBadge status="pending" /> : <span className="text-sm font-semibold tabular-nums">{rm(b.totalSen)}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {locked ? (
                  <span className="text-xs text-muted-foreground">{paid}/{occupants.length} dah bayar · jumlah dikunci selepas bayaran pertama</span>
                ) : (
                  <Button variant={b.totalSen == null ? "primary" : "secondary"} className="h-9" onClick={() => setAmountFor(b)}>
                    {b.totalSen == null ? "Isi jumlah" : <><Pencil className="size-4" /> Ubah jumlah</>}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
        <Button variant="secondary" className="self-start" onClick={() => toast("Semua bil November dah wujud")}><Plus className="size-4" /> Cipta bil bulan ini sekarang</Button>
      </Card>

      <Card className="flex flex-col gap-3">
        <SectionTitle>Tetapan kategori</SectionTitle>
        <p className="text-sm text-muted-foreground">Perubahan hanya kena pada bil yang dicipta selepas ini.</p>
        <ul className="flex flex-col divide-y divide-border">
          {categories.map((c) => (
            <li key={c.code} className="flex items-center gap-3 py-2.5">
              <div className="flex-1">
                <p className="text-sm font-semibold">{c.name}</p>
                <p className="text-xs text-muted-foreground tabular-nums">Bil hari {c.billingDay} · akhir hari {c.dueDay} · {c.defaultSen == null ? "jumlah berubah" : rm(c.defaultSen)}</p>
              </div>
              <Button variant="ghost" size="icon" aria-label={`Ubah ${c.name}`} onClick={() => setCatFor(c)}><Pencil className="size-4" /></Button>
            </li>
          ))}
        </ul>
      </Card>

      {amountFor && <AmountSheet bill={amountFor} onClose={() => setAmountFor(null)} />}
      {catFor && <CategorySheet cat={catFor} onClose={() => setCatFor(null)} />}
    </>
  );
}

function AmountSheet({ bill, onClose }: { bill: Bill; onClose: () => void }) {
  const { categories, occupants, actions } = useStore();
  const cat = categories.find((c) => c.code === bill.code)!;
  const [amount, setAmount] = useState(bill.totalSen == null ? "" : (bill.totalSen / 100).toFixed(2));
  const [due, setDue] = useState(bill.dueDate);
  const [file, setFile] = useState<string | null>(bill.statement);
  const [err, setErr] = useState("");
  const n = occupants.filter((o) => o.isActive).length;
  const sen = Math.round(parseFloat(amount.replace(/,/g, "")) * 100);
  const valid = Number.isFinite(sen) && sen > 0;
  const share = valid ? Math.ceil(sen / (n * 10)) * 10 : 0;
  const save = () => {
    if (!valid) { setErr("Masukkan jumlah yang sah."); return; }
    actions.setBillAmount(bill.id, sen, due, file);
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={`${bill.totalSen == null ? "Isi" : "Ubah"} jumlah ${cat.name}`} description={monthLabel(bill.month)}
      footer={<Button variant="primary" size="lg" className="w-full" onClick={save}>Simpan & maklumkan penghuni</Button>}>
      <div className="flex flex-col gap-4">
        <Field label="Jumlah bil" error={err}><MoneyInput value={amount} onChange={(e) => { setAmount(e.target.value); setErr(""); }} placeholder="0.00" /></Field>
        {valid && (
          <div className="rounded-item bg-muted/60 px-4 py-3 text-sm">
            <p><b className="tabular-nums">{rm(share)}</b> seorang × {n} penghuni</p>
            <p className="text-xs text-muted-foreground">Dibundarkan ke atas ke 10 sen. Lebihan {rm(share * n - sen)} masuk akaun rumah.</p>
          </div>
        )}
        <Field label="Tarikh akhir" hint={due < TODAY ? "Tarikh ini dah lepas: semua penghuni akan terus jadi Lewat." : undefined}>
          <Input type="date" value={due} min={bill.billedOn} onChange={(e) => setDue(e.target.value)} />
        </Field>
        <Field label="Penyata asal (pilihan)" hint="PDF atau gambar. Semua penghuni boleh lihat.">
          <span className="relative flex items-center gap-3 rounded-item border-2 border-dashed border-input px-4 py-3">
            {file ? <FileText className="size-5 text-muted-foreground" /> : <Upload className="size-5 text-muted-foreground" />}
            <span className="truncate text-sm">{file ?? "Tekan untuk pilih fail"}</span>
            <input type="file" accept="application/pdf,image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => setFile(e.target.files?.[0]?.name ?? file)} />
          </span>
        </Field>
        <p className="text-xs text-muted-foreground">Jumlah boleh diubah sehingga bayaran pertama dihantar. Selepas itu ia dikunci.</p>
      </div>
    </Sheet>
  );
}

function CategorySheet({ cat, onClose }: { cat: Category; onClose: () => void }) {
  const { actions } = useStore();
  const [billingDay, setBillingDay] = useState(String(cat.billingDay));
  const [dueDay, setDueDay] = useState(String(cat.dueDay));
  const [amount, setAmount] = useState(cat.defaultSen == null ? "" : (cat.defaultSen / 100).toFixed(2));
  const save = () => {
    actions.updateCategory(cat.code, {
      billingDay: Number(billingDay), dueDay: Number(dueDay),
      defaultSen: cat.kind === "fixed" ? Math.round(parseFloat(amount) * 100) : null,
    });
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={`Tetapan ${cat.name}`} description={cat.kind === "fixed" ? "Bil tetap, dicipta automatik dengan jumlah ini." : "Bil berubah, admin isi jumlah setiap bulan."}
      footer={<Button variant="primary" size="lg" className="w-full" onClick={save}>Simpan tetapan</Button>}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hari bil"><Input type="number" inputMode="numeric" min={1} max={31} value={billingDay} onChange={(e) => setBillingDay(e.target.value)} /></Field>
          <Field label="Hari tarikh akhir"><Input type="number" inputMode="numeric" min={1} max={31} value={dueDay} onChange={(e) => setDueDay(e.target.value)} /></Field>
        </div>
        {cat.kind === "fixed" && <Field label="Jumlah bulanan"><MoneyInput value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>}
        <p className="text-xs text-muted-foreground">Kalau hari tu tiada dalam sesuatu bulan (contoh 31 Februari), hari terakhir bulan itu digunakan.</p>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Penghuni
// ---------------------------------------------------------------------------

function PenghuniAdmin() {
  const { occupants, me } = useStore();
  const [adding, setAdding] = useState(false);
  const [sel, setSel] = useState<Occupant | null>(null);
  return (
    <>
      <Card className="flex flex-col gap-3">
        <SectionTitle aside={`${occupants.filter((o) => o.isActive).length} aktif`}>Penghuni</SectionTitle>
        <ul className="flex flex-col">
          {occupants.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => setSel(o)} className={cx("flex w-full items-center gap-3 rounded-item px-1 py-2 text-left hover:bg-accent", !o.isActive && "opacity-60")}>
                <Avatar occ={o} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{o.fullName}{o.id === me.id && " (anda)"}</p>
                  <p className="font-mono text-xs text-muted-foreground">@{o.username}</p>
                </div>
                {o.isAdmin && <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium"><ShieldCheck className="size-3.5" />Admin</span>}
                {!o.isActive && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Tidak aktif</span>}
              </button>
            </li>
          ))}
        </ul>
        <Button variant="primary" size="lg" className="w-full" onClick={() => setAdding(true)}><Plus className="size-5" /> Tambah penghuni</Button>
      </Card>
      {adding && <AddOccupantSheet onClose={() => setAdding(false)} />}
      {sel && <OccupantSheet occ={occupants.find((o) => o.id === sel.id)!} onClose={() => setSel(null)} />}
    </>
  );
}

function tempPassword() {
  const w = ["rumah", "bilik", "dapur", "pintu", "kunci", "lampu"];
  return `${w[Math.floor(Math.random() * w.length)]}-${Math.floor(1000 + Math.random() * 9000)}`;
}

function AddOccupantSheet({ onClose }: { onClose: () => void }) {
  const { actions, occupants } = useStore();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [pw] = useState(tempPassword);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<{ name?: string; user?: string }>({});
  const save = () => {
    const e: typeof err = {};
    if (!fullName.trim()) e.name = "Nama wajib diisi.";
    if (!/^[a-z0-9_.]{3,20}$/.test(username)) e.user = "3–20 aksara: huruf kecil, nombor, _ atau .";
    else if (occupants.some((o) => o.username === username)) e.user = "Username ini dah digunakan.";
    setErr(e);
    if (Object.keys(e).length) return;
    actions.addOccupant({ fullName: fullName.trim(), username, phone, isAdmin });
    setDone(true);
  };
  if (done) return <TempPasswordSheet title="Akaun dicipta" who={fullName} username={username} pw={pw} onClose={onClose} />;
  return (
    <Sheet open onClose={onClose} title="Tambah penghuni"
      footer={<Button variant="primary" size="lg" className="w-full" onClick={save}>Cipta akaun</Button>}>
      <div className="flex flex-col gap-4">
        <Field label="Nama penuh" error={err.name}><Input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="off" /></Field>
        <Field label="Username" hint="Untuk log masuk. Tak boleh ditukar kemudian." error={err.user}>
          <Input value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} autoCapitalize="none" autoComplete="off" className="font-mono" />
        </Field>
        <Field label="No. telefon (pilihan)"><Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <label className="flex items-center justify-between gap-3 rounded-item bg-muted/60 px-4 py-3">
          <span><span className="block text-sm font-semibold">Jadikan admin</span><span className="text-xs text-muted-foreground">Boleh urus bil, penghuni dan bayaran.</span></span>
          <input type="checkbox" checked={isAdmin} onChange={(e) => setIsAdmin(e.target.checked)} className="size-5 accent-[var(--primary)]" />
        </label>
        <p className="text-xs text-muted-foreground">Password sementara akan dijana. Penghuni wajib tukar semasa log masuk pertama.</p>
      </div>
    </Sheet>
  );
}

function TempPasswordSheet({ title, who, username, pw, onClose }: { title: string; who: string; username: string; pw: string; onClose: () => void }) {
  const { toast } = useStore();
  return (
    <Sheet open onClose={onClose} title={title} description={`Beri butiran ini kepada ${who} secara terus.`}
      footer={<Button variant="primary" size="lg" className="w-full" onClick={onClose}>Selesai</Button>}>
      <div className="flex flex-col gap-3">
        <div className="rounded-item bg-muted/60 p-4 font-mono text-sm">
          <p>Username: <b>{username}</b></p>
          <p>Password sementara: <b>{pw}</b></p>
        </div>
        <Button variant="secondary" className="self-start" onClick={() => { navigator.clipboard?.writeText(`Username: ${username}\nPassword: ${pw}`).catch(() => {}); toast("Disalin"); }}>
          <Copy className="size-4" /> Salin
        </Button>
        <p className="text-xs text-muted-foreground">Password ini hanya dipapar sekali. Penghuni akan diminta tukar semasa log masuk.</p>
      </div>
    </Sheet>
  );
}

function OccupantSheet({ occ, onClose }: { occ: Occupant; onClose: () => void }) {
  const { me, actions, recipient } = useStore();
  const [confirm, setConfirm] = useState<null | "deactivate" | "reset">(null);
  const [pw, setPw] = useState<string | null>(null);
  const isMe = occ.id === me.id;
  const isRecipient = recipient.occupantId === occ.id;
  if (pw) return <TempPasswordSheet title="Password diset semula" who={occ.name} username={occ.username} pw={pw} onClose={onClose} />;
  return (
    <Sheet open onClose={onClose} title={occ.fullName} description={`@${occ.username}`}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3"><Avatar occ={occ} size={48} />
          <dl className="flex-1 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Telefon</dt><dd>{occ.phone ?? "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Masuk</dt><dd>{shortDate(occ.joinedOn)} {occ.joinedOn.slice(0, 4)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Status</dt><dd>{occ.isActive ? "Aktif" : "Tidak aktif"}</dd></div>
          </dl>
        </div>
        <div className="flex flex-col gap-2">
          <Button variant="secondary" onClick={() => setConfirm("reset")}><KeyRound className="size-4" /> Set semula password</Button>
          <Button variant="secondary" disabled={isRecipient && occ.isAdmin} onClick={() => actions.setAdmin(occ.id, !occ.isAdmin)}>
            {occ.isAdmin ? <><Shield className="size-4" /> Tarik hak admin</> : <><ShieldCheck className="size-4" /> Jadikan admin</>}
          </Button>
          {occ.isActive ? (
            <Button variant="secondary" disabled={isMe || isRecipient} onClick={() => setConfirm("deactivate")} className="text-destructive"><UserX className="size-4" /> Nyahaktif akaun</Button>
          ) : (
            <Button variant="secondary" onClick={() => actions.setActive(occ.id, true)}><UserCheck className="size-4" /> Aktifkan semula</Button>
          )}
          {isRecipient && <p className="text-xs text-muted-foreground">{occ.name} ialah penerima bayaran, jadi tak boleh dinyahaktif atau ditarik hak admin. Tukar penerima dulu.</p>}
          {isMe && !isRecipient && <p className="text-xs text-muted-foreground">Anda tak boleh nyahaktif akaun sendiri.</p>}
        </div>
      </div>
      <Confirm open={confirm === "deactivate"} onClose={() => setConfirm(null)} title={`Nyahaktif ${occ.name}?`}
        description={`${occ.name} akan dilog keluar dari semua peranti dan tidak dimasukkan dalam bil baharu. Bil sedia ada masih perlu dibayar dan sejarah disimpan.`}
        actions={<><Button variant="ghost" onClick={() => setConfirm(null)}>Batal</Button><Button variant="destructive" onClick={() => { actions.setActive(occ.id, false); setConfirm(null); }}>Nyahaktif</Button></>} />
      <Confirm open={confirm === "reset"} onClose={() => setConfirm(null)} title={`Set semula password ${occ.name}?`}
        description={`${occ.name} akan dilog keluar dan perlu tukar password semasa log masuk seterusnya.`}
        actions={<><Button variant="ghost" onClick={() => setConfirm(null)}>Batal</Button><Button variant="primary" onClick={() => { actions.resetPassword(occ.id); setConfirm(null); setPw(tempPassword()); }}>Set semula</Button></>} />
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Penerima
// ---------------------------------------------------------------------------

function PenerimaAdmin() {
  const { recipient, occupants, actions } = useStore();
  const [r, setR] = useState(recipient);
  const [qr, setQr] = useState("duitnow-qr-amin.png");
  const admins = occupants.filter((o) => o.isAdmin && o.isActive);
  return (
    <Card className="flex flex-col gap-4">
      <SectionTitle>Penerima bayaran</SectionTitle>
      <p className="text-sm text-muted-foreground">Semua penghuni pindah wang kepada ketua rumah. Butiran ini dipapar di skrin bayar.</p>
      <Field label="Ketua rumah" hint="Mesti admin yang aktif.">
        <select value={r.occupantId} onChange={(e) => setR({ ...r, occupantId: e.target.value })} className={inputClass}>
          {admins.map((o) => <option key={o.id} value={o.id}>{o.fullName}</option>)}
        </select>
      </Field>
      <Field label="QR DuitNow (wajib)">
        <span className="relative flex items-center gap-3 rounded-item border-2 border-dashed border-input px-4 py-3">
          <QrCode className="size-6 text-muted-foreground" />
          <span className="truncate text-sm">{qr}</span>
          <span className="ml-auto text-xs font-semibold">Tukar</span>
          <input type="file" accept="image/*" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => setQr(e.target.files?.[0]?.name ?? qr)} />
        </span>
      </Field>
      <Field label="Nama pemegang akaun"><Input value={r.accountName} onChange={(e) => setR({ ...r, accountName: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Bank"><Input value={r.bank} onChange={(e) => setR({ ...r, bank: e.target.value })} /></Field>
        <Field label="No. akaun"><Input inputMode="numeric" value={r.accountNumber} onChange={(e) => setR({ ...r, accountNumber: e.target.value })} /></Field>
      </div>
      <Button variant="primary" size="lg" className="w-full" onClick={() => actions.saveRecipient(r)}>Simpan</Button>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Log audit
// ---------------------------------------------------------------------------

function LogAdmin() {
  const { audit, occName } = useStore();
  return (
    <Card className="flex flex-col gap-3">
      <SectionTitle aside="Tidak boleh diubah atau dipadam">Log audit</SectionTitle>
      <ol className="flex flex-col divide-y divide-border">
        {audit.map((a) => (
          <li key={a.id} className="flex flex-col gap-0.5 py-2.5 first:pt-0">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold">{a.action}</p>
              <p className="flex-none text-xs text-muted-foreground tabular-nums">{shortDate(a.at.slice(0, 10))}, {a.at.slice(11)}</p>
            </div>
            <p className="text-sm">{a.detail}</p>
            <p className="text-xs text-muted-foreground">oleh {a.actor === "sistem" ? "sistem (job harian)" : occName(a.actor)}{a.reason && <> · sebab: “{a.reason}”</>}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
