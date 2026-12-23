"use client";

import { ErrorMessage } from "@/components/account/error-message";

export default function RootError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-10">
      <ErrorMessage retry={retry} />
    </main>
  );
}
