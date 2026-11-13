"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * Temporary scaffold verification: confirms the Next.js app can reach the
 * local Supabase instance (Auth API). Remove once real pages are built.
 */
export default function SupabaseStatus() {
  const [status, setStatus] = useState<"checking" | "ok" | "error">(
    "checking",
  );

  useEffect(() => {
    const supabase = createClient();
    supabase.auth
      .getSession()
      .then(({ error }) => setStatus(error ? "error" : "ok"))
      .catch(() => setStatus("error"));
  }, []);

  const label: Record<typeof status, string> = {
    checking: "Menyemak sambungan Supabase…",
    ok: "Supabase local tersambung ✓",
    error: "Supabase local tidak dapat disambung ✗",
  };

  const color: Record<typeof status, string> = {
    checking: "bg-zinc-100 text-zinc-600",
    ok: "bg-emerald-100 text-emerald-700",
    error: "bg-red-100 text-red-700",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${color[status]}`}
    >
      {label[status]}
    </span>
  );
}
