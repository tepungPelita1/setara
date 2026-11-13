import SupabaseStatus from "@/components/SupabaseStatus";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-50 px-6 py-24 dark:bg-black">
      <h1 className="text-4xl font-semibold tracking-tight text-black dark:text-zinc-50">
        Setara
      </h1>
      <p className="max-w-md text-center text-lg leading-8 text-zinc-600 dark:text-zinc-400">
        Pengurusan bil sewa &amp; utiliti rumah kongsi. Setup lokal siap —
        halaman penduduk dan admin akan dibina di sini.
      </p>
      <SupabaseStatus />
    </main>
  );
}
