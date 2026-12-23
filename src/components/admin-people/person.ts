import type { Occupant } from "@/lib/data/types";

/** An occupant with what they still owe across all months. */
export type Person = Occupant & { owedSen: number; owedBills: number };
