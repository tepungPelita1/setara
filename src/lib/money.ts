// Money is integer sen everywhere. Format only at the display edge.

export const MAX_AMOUNT_SEN = 100_000_000;

/** 123030 -> "RM1,230.30" */
export function formatRM(sen: number): string {
  const abs = Math.abs(sen);
  const ringgit = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sen < 0 ? "-" : ""}RM${ringgit}.${String(abs % 100).padStart(2, "0")}`;
}

/** 24005 -> "240.05", for prefilling an amount input. */
export function senToInput(sen: number): string {
  return `${Math.floor(sen / 100)}.${String(sen % 100).padStart(2, "0")}`;
}

/**
 * "1,234.5" -> 123450. Returns null when the text is not a positive amount with at most
 * two decimals. Parsed as text, never through a float.
 */
export function parseRM(input: string): number | null {
  const m = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(input.trim().replace(/^RM\s*/i, ""));
  if (!m) return null;
  const sen = Number(m[1].replace(/,/g, "")) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return sen >= 1 && sen <= MAX_AMOUNT_SEN ? sen : null;
}

/** Per-person share, rounded up to the next 10 sen (PRD 8). */
export function allocateShare(totalSen: number, occupants: number): number {
  return Math.ceil(totalSen / (occupants * 10)) * 10;
}
