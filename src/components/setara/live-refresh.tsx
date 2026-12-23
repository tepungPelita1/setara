"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
// Side effect: catches Chrome's one-time install prompt early, so Profil can offer it later.
import "@/components/account/install-store";

const EVERY_MS = 30_000;

/**
 * A refresh that fails on a weak signal, or right after a deploy, makes Next.js reload the whole
 * page. That would lose a picked receipt or typed text, so never refresh under an open form.
 */
const isEditing = () =>
  [...document.querySelectorAll('form, [role="dialog"], [role="alertdialog"]')].some((el) => el.checkVisibility());

/** Keeps the open page current: re-reads on return to the app and every 30 s while visible. */
export function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible" && navigator.onLine && !isEditing()) router.refresh();
    };
    const timer = setInterval(refresh, EVERY_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  return null;
}
