"use client";

import { ErrorMessage } from "@/components/account/error-message";

/** Keeps the navigation on screen when a page fails. */
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorMessage retry={retry} />;
}
