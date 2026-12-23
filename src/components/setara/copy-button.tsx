"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/** Copies `value`. `what` completes the toast: "Nombor akaun disalin". */
export function CopyButton({ value, what }: { value: string; what: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.add({ title: `${what} disalin`, type: "success" });
    } catch {
      toast.add({ title: "Tak dapat salin. Tekan lama pada teks untuk salin.", type: "error" });
    }
  }
  return <Button variant="ghost" size="icon" aria-label={`Salin ${what.toLowerCase()}`} onClick={copy}><Copy /></Button>;
}
