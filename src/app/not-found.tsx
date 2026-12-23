import type { Metadata } from "next";
import { NotFoundMessage } from "@/components/account/not-found-message";

export const metadata: Metadata = { title: "Halaman tidak dijumpai" };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-10">
      <NotFoundMessage />
    </main>
  );
}
