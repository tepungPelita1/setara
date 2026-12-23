import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z, ZodType } from "zod";
import { DataError, errorMessage } from "@/lib/data/errors";

export type ActionResult<T = null> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/**
 * Validates the input, runs the change and turns failures into a Malay message.
 * Unknown errors are logged here and shown only as a generic message.
 */
export async function runAction<S extends ZodType, T>(
  schema: S, input: unknown, change: (input: z.output<S>) => Promise<T>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return { ok: false, error: Object.values(fieldErrors)[0] ?? "Input tidak sah.", fieldErrors };
  }
  try {
    return { ok: true, data: await change(parsed.data) };
  } catch (error) {
    unstable_rethrow(error);
    if (!(error instanceof DataError)) console.error(error);
    return { ok: false, error: errorMessage(error) };
  }
}
