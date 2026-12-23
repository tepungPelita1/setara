"use client";

import "./globals.css";
import type { CSSProperties } from "react";
import { ErrorMessage } from "@/components/account/error-message";
import { ThemeSync } from "@/components/account/theme-sync";

// Replaces the root layout, so next/font is not set up: give the font token a system font.
const FONT = { "--font-geist-sans": "ui-sans-serif" } as CSSProperties;

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="ms" className="h-full antialiased" style={FONT}>
      <body className="flex min-h-full flex-col">
        <title>Ada masalah · Setara</title>
        <ThemeSync />
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-10">
          <ErrorMessage retry={retry} />
        </main>
      </body>
    </html>
  );
}
