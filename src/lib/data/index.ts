import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createDemoRepository } from "./demo/repository";
import { demoDb } from "./demo/store";
import type { Repository } from "./repository";

export type { Repository } from "./repository";
export * from "./types";

const DEMO_COOKIE = "setara_demo_sesi";
const YEAR = 60 * 60 * 24 * 365;

/**
 * The data layer for the current request. `SETARA_DATA_DRIVER` picks the driver:
 * - `demo`: in-memory sample house. Never use it for real money; a restart wipes it.
 * - `supabase`: not connected yet. Implement `Repository` over the RPCs in
 *   supabase/migrations and return it here; no screen needs to change.
 *
 * `next dev` defaults to demo. A production server must set the variable on purpose, so
 * sample data can never go live by accident.
 */
export const getRepository = cache(async (): Promise<Repository> => {
  const jar = await cookies();
  // Keeps everything after this out of prerenders, so callers may read the clock.
  await io();
  const driver = process.env.SETARA_DATA_DRIVER ?? (process.env.NODE_ENV === "development" ? "demo" : undefined);
  if (driver !== "demo") {
    throw new Error(`SETARA_DATA_DRIVER=${driver ?? "(unset)"} is not available. Only "demo" is implemented so far.`);
  }
  return createDemoRepository(demoDb(), {
    async get() {
      return jar.get(DEMO_COOKIE)?.value ?? null;
    },
    async set(token) {
      jar.set(DEMO_COOKIE, token, {
        httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: YEAR,
      });
    },
    async clear() {
      jar.delete(DEMO_COOKIE);
    },
  });
});
