"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action-result";

type Failure = { error: string; fieldErrors: Record<string, string> };

/**
 * Runs a server action with pending state and errors in one place.
 *
 *   const { pending, failure, submit, reset } = useSubmit();
 *   submit(() => resetPaymentAction({ paymentId, reason }), { success: "Bayaran diset semula", onSuccess: close });
 *
 * `failure.fieldErrors` holds messages by field name; `failure.error` is the overall message.
 * Failures are shown by the form, not in a toast, so they stay on screen.
 */
export function useSubmit() {
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<Failure | null>(null);

  function submit<T>(action: () => Promise<ActionResult<T>>, options: { success?: string; onSuccess?: (data: T) => void } = {}) {
    if (pending) return;
    setFailure(null);
    startTransition(async () => {
      let result: ActionResult<T>;
      try {
        result = await action();
      } catch (error) {
        unstable_rethrow(error); // redirects
        setFailure({ error: "Tak dapat hubungi server. Semak sambungan internet dan cuba lagi.", fieldErrors: {} });
        return;
      }
      if (!result.ok) {
        setFailure({ error: result.error, fieldErrors: result.fieldErrors ?? {} });
        return;
      }
      if (options.success) toast.add({ title: options.success, type: "success" });
      options.onSuccess?.(result.data);
    });
  }

  return { pending, failure, submit, reset: () => setFailure(null) };
}
