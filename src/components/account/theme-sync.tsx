"use client";

import { useLayoutEffect } from "react";
import { applyTheme, readTheme } from "./theme-store";

/**
 * Re-applies the stored theme where the inline script in the root layout can't: when React
 * creates <html> in the browser, and after the Strict Mode remount in development.
 */
export function ThemeSync() {
  useLayoutEffect(() => applyTheme(readTheme()), []);
  return null;
}
