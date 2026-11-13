"use client";

import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase browser client for Client Components.
 *
 * Uses the anon key only. Row Level Security (RLS) enforces what an
 * anonymous browser session can read/write, so this is safe to expose.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
