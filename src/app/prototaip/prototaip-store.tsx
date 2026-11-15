"use client";
// PROTOTYPE ONLY: in-memory state and actions. A reload resets everything.

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AUDIT, BILLS, CATEGORIES, ME_ID, NOTICES, OCCUPANTS, PAYMENTS, RECIPIENT, TODAY,
  activePayment, monthShort, rm, shareSen, statusOf,
  type AuditEntry, type Bill, type Category, type Notice, type Occupant, type Payment,
} from "./prototaip-data";

export type Tab = "utama" | "rumah" | "sejarah" | "profil" | "urus" | "notifikasi";
export type Theme = "system" | "light" | "dark";
export type Sheet =
  | { kind: "cell"; billId: string; occupantId: string }
  | { kind: "pay"; billId: string }
  | { kind: "receipt"; paymentId: string }
  | null;

function useStoreValue() {
  const [occupants, setOccupants] = useState<Occupant[]>(OCCUPANTS);
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [bills, setBills] = useState<Bill[]>(BILLS);
  const [payments, setPayments] = useState<Payment[]>(PAYMENTS);
  const [notices, setNotices] = useState<Notice[]>(NOTICES);
  const [audit, setAudit] = useState<AuditEntry[]>(AUDIT);
  const [recipient, setRecipient] = useState(RECIPIENT);
  const [adminMode, setAdminMode] = useState(true);
  const [tab, setTab] = useState<Tab>("utama");
  const [month, setMonth] = useState("2026-11");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  const me = occupants.find((o) => o.id === ME_ID)!;
  const isAdmin = adminMode && me.isAdmin;
  const nextId = (p: string) => `${p}-${++seq.current}`;
  const now = () => `${TODAY} ${new Date().toTimeString().slice(0, 5)}`;

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const log = (action: string, detail: string, reason: string | null = null) =>
    setAudit((a) => [{ id: nextId("a"), at: now(), actor: me.id, action, detail, reason }, ...a]);

  const billName = (b: Bill) => `${categories.find((c) => c.code === b.code)!.name} ${monthShort(b.month)}`;
  const occName = (id: string) => occupants.find((o) => o.id === id)?.name ?? id;
  const share = (b: Bill) => (b.totalSen == null ? null : shareSen(b.totalSen, b.occupantCount));

  const actions = {
    submitPayment(billId: string, receipt: string) {
      const b = bills.find((x) => x.id === billId)!;
      const t = new Date().toTimeString().slice(0, 5);
      setPayments((ps) => [...ps, { id: nextId("p"), billId, occupantId: me.id, at: TODAY, time: t, receipt, recordedBy: null, reason: null, voided: null }]);
      setNotices((n) => [{ id: nextId("n"), kind: "payment_submitted", title: `Bayaran ${categories.find((c) => c.code === b.code)!.name} dihantar`, body: `${rm(share(b)!)} untuk ${billName(b)}. Status: Dibayar.`, at: TODAY, read: false }, ...n]);
      log("Bayaran dihantar", `${me.name} · ${billName(b)} · ${rm(share(b)!)}`);
      setSheet(null);
      toast("Bayaran dihantar");
    },
    resetPayment(paymentId: string, reason: string) {
      const p = payments.find((x) => x.id === paymentId)!;
      const b = bills.find((x) => x.id === p.billId)!;
      setPayments((ps) => ps.map((x) => (x.id === paymentId ? { ...x, voided: { reason, by: me.id, at: TODAY } } : x)));
      log("Bayaran diset semula", `${occName(p.occupantId)} · ${billName(b)}`, reason);
      setSheet(null);
      toast(`Bayaran ${occName(p.occupantId)} diset semula`);
    },
    recordOnBehalf(billId: string, occupantId: string, reason: string) {
      const b = bills.find((x) => x.id === billId)!;
      setPayments((ps) => [...ps, { id: nextId("p"), billId, occupantId, at: TODAY, time: new Date().toTimeString().slice(0, 5), receipt: null, recordedBy: me.id, reason, voided: null }]);
      log("Bayaran direkod bagi pihak", `${occName(occupantId)} · ${billName(b)} · ${rm(share(b)!)}`, reason);
      setSheet(null);
      toast(`Bayaran ${occName(occupantId)} direkod`);
    },
    setBillAmount(billId: string, totalSen: number, dueDate: string, statement: string | null) {
      const b = bills.find((x) => x.id === billId)!;
      const n = occupants.filter((o) => o.isActive).length;
      setBills((bs) => bs.map((x) => (x.id === billId ? { ...x, totalSen, dueDate, statement: statement ?? x.statement, occupantCount: n } : x)));
      log(b.totalSen == null ? "Jumlah bil diisi" : "Jumlah bil diubah", `${billName(b)}: ${rm(totalSen)}, tarikh akhir ${dueDate}`);
      toast("Jumlah disimpan. Penghuni dimaklumkan.");
    },
    updateCategory(code: string, patch: Partial<Category>) {
      setCategories((cs) => cs.map((c) => (c.code === code ? { ...c, ...patch } : c)));
      log("Kategori dikemas kini", categories.find((c) => c.code === code)!.name);
      toast("Tetapan kategori disimpan");
    },
    addOccupant(o: { fullName: string; username: string; phone: string; isAdmin: boolean }) {
      const colors = ["#2f6fd6", "#b4532a", "#7a4cc2", "#0f7a52", "#c2417a", "#5b6b2a", "#1f7f8f", "#8a5a12"];
      setOccupants((os) => [...os, {
        id: o.username, name: o.fullName.split(" ")[0], fullName: o.fullName, username: o.username, phone: o.phone || null,
        isAdmin: o.isAdmin, isActive: true, color: colors[os.length % colors.length], joinedOn: TODAY,
      }]);
      log("Penghuni ditambah", `${o.fullName} (${o.username})`);
      toast("Akaun dicipta");
    },
    setAdmin(id: string, value: boolean) {
      setOccupants((os) => os.map((o) => (o.id === id ? { ...o, isAdmin: value } : o)));
      log(value ? "Hak admin diberi" : "Hak admin ditarik", occName(id));
      toast(value ? `${occName(id)} kini admin` : `${occName(id)} bukan admin lagi`);
    },
    setActive(id: string, value: boolean) {
      setOccupants((os) => os.map((o) => (o.id === id ? { ...o, isActive: value } : o)));
      log(value ? "Penghuni diaktifkan semula" : "Penghuni dinyahaktif", occName(id));
      toast(value ? `${occName(id)} diaktifkan semula` : `${occName(id)} dinyahaktif`);
    },
    resetPassword(id: string) {
      log("Password diset semula", occName(id));
    },
    saveRecipient(r: typeof RECIPIENT) {
      setRecipient(r);
      log("Penerima bayaran dikemas kini", `${occName(r.occupantId)} · ${r.bank}`);
      toast("Butiran penerima disimpan");
    },
    markAllRead() {
      setNotices((n) => n.map((x) => ({ ...x, read: true })));
    },
  };

  const obligation = (b: Bill, occupantId: string) => {
    const p = activePayment(payments, b.id, occupantId);
    return { payment: p, ...statusOf(b, p), shareSen: share(b) };
  };

  return {
    occupants, categories, bills, payments, notices, audit, recipient, me, isAdmin,
    adminMode, setAdminMode, tab, setTab, month, setMonth, sheet, setSheet, toastMsg, toast,
    billName, occName, share, obligation, actions,
  };
}

type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

export function useMonthBills(month: string) {
  const { bills, categories } = useStore();
  return useMemo(
    () => categories.map((c) => bills.find((b) => b.code === c.code && b.month === month)).filter((b): b is Bill => !!b),
    [bills, categories, month],
  );
}
