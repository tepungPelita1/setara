"use client";
// PROTOTYPE ONLY: app shell, login, first-login password change and the prototype control bar.

import { useEffect, useState } from "react";
import { Clock, FlaskConical, House, LayoutGrid, Settings, User, X } from "lucide-react";
import { StoreProvider, useStore, type Tab, type Theme } from "./prototaip-store";
import { NotifikasiScreen, PasswordFields, ProfilScreen, RumahScreen, SejarahScreen, Sheets, UtamaScreen } from "./prototaip-occupant";
import { UrusScreen } from "./prototaip-admin";
import { Button, Field, Input, Toast, cx } from "./prototaip-ui";

type Stage = "login" | "first" | "app";

export default function PrototaipApp() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

function Shell() {
  const [stage, setStage] = useState<Stage>("app");
  const [theme, setTheme] = useState<Theme>("system");
  const { toastMsg, setTab, setSheet } = useStore();

  useEffect(() => {
    const el = document.documentElement;
    if (theme === "system") el.removeAttribute("data-theme");
    else el.setAttribute("data-theme", theme);
  }, [theme]);

  const restart = () => { setSheet(null); setTab("utama"); setStage("login"); };

  return (
    <>
      {stage === "login" && <LoginScreen onDone={() => setStage("first")} />}
      {stage === "first" && <FirstLoginScreen onDone={() => setStage("app")} />}
      {stage === "app" && <AppFrame theme={theme} setTheme={setTheme} onLogout={restart} />}
      <ProtoBar theme={theme} setTheme={setTheme} onRestart={restart} />
      <Toast message={toastMsg} />
    </>
  );
}

function Logo({ size = 56 }: { size?: number }) {
  return (
    <span className="grid place-items-center rounded-[18px] bg-primary font-bold text-primary-foreground" style={{ width: size, height: size, fontSize: size * 0.45 }} aria-hidden="true">S</span>
  );
}

function AuthFrame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-card bg-card p-6 shadow-card ring-1 ring-[var(--card-ring)]">{children}</div>
    </main>
  );
}

function LoginScreen({ onDone }: { onDone: () => void }) {
  const [u, setU] = useState("amin");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!u || !p) { setErr("Username atau password salah."); return; }
    setBusy(true);
    setTimeout(onDone, 600);
  };
  return (
    <AuthFrame>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo />
          <div>
            <h1 className="text-[22px] font-[650] tracking-tight">Setara</h1>
            <p className="text-sm text-muted-foreground">Bil rumah, dibahagi sama rata.</p>
          </div>
        </div>
        <Field label="Username"><Input value={u} onChange={(e) => { setU(e.target.value.toLowerCase()); setErr(""); }} autoCapitalize="none" autoComplete="username" /></Field>
        <Field label="Password" error={err}><Input type="password" value={p} onChange={(e) => { setP(e.target.value); setErr(""); }} autoComplete="current-password" placeholder="Apa-apa pun boleh (prototaip)" /></Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={busy}>{busy ? "Sedang log masuk…" : "Log masuk"}</Button>
        <p className="text-center text-xs text-muted-foreground">Lupa password? Minta admin rumah set semula.</p>
      </form>
    </AuthFrame>
  );
}

function FirstLoginScreen({ onDone }: { onDone: () => void }) {
  return (
    <AuthFrame>
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-[22px] font-[650] tracking-tight">Tetapkan password baharu</h1>
          <p className="mt-1 text-sm text-muted-foreground">Ini log masuk pertama anda. Gantikan password sementara daripada admin dengan password anda sendiri.</p>
        </div>
        <PasswordFields />
        <Button variant="primary" size="lg" className="w-full" onClick={onDone}>Simpan & teruskan</Button>
      </div>
    </AuthFrame>
  );
}

const TABS: { v: Tab; label: string; icon: typeof House; admin?: boolean }[] = [
  { v: "utama", label: "Utama", icon: House },
  { v: "rumah", label: "Rumah", icon: LayoutGrid },
  { v: "sejarah", label: "Sejarah", icon: Clock },
  { v: "profil", label: "Profil", icon: User },
  { v: "urus", label: "Urus", icon: Settings, admin: true },
];

function AppFrame({ theme, setTheme, onLogout }: { theme: Theme; setTheme: (t: Theme) => void; onLogout: () => void }) {
  const { tab, setTab, isAdmin } = useStore();
  const tabs = TABS.filter((t) => !t.admin || isAdmin);
  const current = tab === "urus" && !isAdmin ? "utama" : tab;

  useEffect(() => { window.scrollTo({ top: 0 }); }, [current]);

  return (
    <div className="lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 flex-none flex-col gap-6 border-r border-border bg-card px-4 py-6 lg:flex">
        <div className="flex items-center gap-2.5 px-2"><Logo size={36} /><span className="text-[17px] font-[650]">Setara</span></div>
        <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
          {tabs.map(({ v, label, icon: Icon }) => (
            <button key={v} type="button" onClick={() => setTab(v)} aria-current={current === v ? "page" : undefined}
              className={cx("flex h-11 items-center gap-3 rounded-full px-4 text-sm font-semibold transition-colors", current === v ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent")}>
              <Icon className="size-5" />{label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-[1080px] px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[calc(96px+env(safe-area-inset-bottom))] lg:px-8 lg:pt-8 lg:pb-12">
        {current === "utama" && <UtamaScreen />}
        {current === "rumah" && <RumahScreen />}
        {current === "sejarah" && <SejarahScreen />}
        {current === "profil" && <ProfilScreen theme={theme} setTheme={setTheme} onLogout={onLogout} />}
        {current === "notifikasi" && <NotifikasiScreen />}
        {current === "urus" && <UrusScreen />}
      </main>

      {/* Mobile / tablet tab bar */}
      <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid h-16 max-w-lg" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
          {tabs.map(({ v, label, icon: Icon }) => (
            <button key={v} type="button" onClick={() => setTab(v)} aria-current={current === v ? "page" : undefined}
              className={cx("flex flex-col items-center justify-center gap-0.5 text-xs transition-colors", current === v ? "font-[650] text-foreground" : "text-muted-foreground")}>
              <span className={cx("grid h-7 w-12 place-items-center rounded-full transition-colors", current === v && "bg-accent")}><Icon className="size-[22px]" /></span>
              {label}
            </button>
          ))}
        </div>
      </nav>

      <Sheets />
    </div>
  );
}

function ProtoBar({ theme, setTheme, onRestart }: { theme: Theme; setTheme: (t: Theme) => void; onRestart: () => void }) {
  const [open, setOpen] = useState(false);
  const { adminMode, setAdminMode } = useStore();
  return (
    <div className="fixed right-2 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[45] lg:bottom-4">
      {open ? (
        <div className="flex w-64 flex-col gap-3 rounded-item border border-dashed border-foreground/40 bg-popover p-3 text-sm shadow-sheet">
          <div className="flex items-center justify-between">
            <span className="font-bold">Kawalan prototaip</span>
            <button type="button" aria-label="Tutup kawalan" onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-full hover:bg-accent"><X className="size-4" /></button>
          </div>
          <p className="text-xs text-muted-foreground">Data dummy, hari ini = 15 Nov 2026. Muat semula halaman untuk reset.</p>
          <label className="flex items-center justify-between gap-2">
            <span>Lihat sebagai admin</span>
            <input type="checkbox" checked={adminMode} onChange={(e) => setAdminMode(e.target.checked)} className="size-5 accent-[var(--primary)]" />
          </label>
          <label className="flex items-center justify-between gap-2">
            <span>Tema</span>
            <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)} className="h-9 rounded-full border border-input bg-card px-3">
              <option value="system">Ikut sistem</option><option value="light">Cerah</option><option value="dark">Gelap</option>
            </select>
          </label>
          <Button variant="secondary" onClick={() => { setOpen(false); onRestart(); }}>Mula dari log masuk</Button>
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="flex h-8 items-center gap-1.5 rounded-full border border-dashed border-foreground/40 bg-popover/90 px-3 text-xs font-bold backdrop-blur">
          <FlaskConical className="size-3.5" /> PROTOTAIP
        </button>
      )}
    </div>
  );
}
