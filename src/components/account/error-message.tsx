"use client";

import { useTransition } from "react";
import { TriangleAlert } from "lucide-react";
import { SubmitButton } from "@/components/setara/submit-button";
import { PageMessage } from "./page-message";

/** Shared by every error boundary. The error itself is never shown; React and the server log it. */
export function ErrorMessage({ retry }: { retry: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <PageMessage
      icon={<TriangleAlert />} title="Ada masalah"
      description="Halaman ini tak dapat dipaparkan. Semak sambungan internet anda, kemudian cuba lagi."
    >
      <SubmitButton size="lg" pending={pending} onClick={() => startTransition(() => retry())}>Cuba lagi</SubmitButton>
    </PageMessage>
  );
}
