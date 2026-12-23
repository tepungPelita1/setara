// Calendar helpers. Business dates are Asia/Kuala_Lumpur (UTC+8, no DST).
// Nothing here reads the clock except `todayMYT`, so components take `today` as a prop.

const SHORT = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
const LONG = [
  "Januari", "Februari", "Mac", "April", "Mei", "Jun",
  "Julai", "Ogos", "September", "Oktober", "November", "Disember",
];
const MYT_MS = 8 * 3_600_000;
const DAY_MS = 86_400_000;

const parts = (iso: string) => iso.split("-").map(Number) as [number, number, number];
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function mytDate(instant: string | number | Date): string {
  return toIso(new Date(instant).getTime() + MYT_MS);
}
export function mytTime(instant: string): string {
  return new Date(new Date(instant).getTime() + MYT_MS).toISOString().slice(11, 16);
}
export function todayMYT(now: number = Date.now()): string {
  return mytDate(now);
}

/** "2026-11-07" -> "7 Nov" */
export function shortDate(iso: string): string {
  const [, m, d] = parts(iso);
  return `${d} ${SHORT[m - 1]}`;
}
/** "2026-11-07" -> "7 Nov 2026" */
export function longDate(iso: string): string {
  return `${shortDate(iso)} ${parts(iso)[0]}`;
}
/** Instant -> "7 Nov, 21:14" in Malaysian time */
export function shortDateTime(instant: string): string {
  return `${shortDate(mytDate(instant))}, ${mytTime(instant)}`;
}
/** "2026-11-01" -> "November 2026" */
export function monthLabel(month: string): string {
  const [y, m] = parts(month);
  return `${LONG[m - 1]} ${y}`;
}
/** "2026-11-01" -> "Nov 2026" */
export function monthShort(month: string): string {
  const [y, m] = parts(month);
  return `${SHORT[m - 1]} ${y}`;
}

export function monthStart(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}
export function addMonths(month: string, n: number): string {
  const [y, m] = parts(month);
  return toIso(Date.UTC(y, m - 1 + n, 1));
}
export function addDays(iso: string, n: number): string {
  return toIso(Date.parse(iso) + n * DAY_MS);
}
/** a - b in whole days */
export function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(a) - Date.parse(b)) / DAY_MS);
}

/** Billing and due date for a month; same rules as private.bill_dates. */
export function billDates(billingDay: number, dueDay: number, month: string) {
  const [y, m] = parts(month);
  const onDay = (offset: number, day: number) => {
    const last = new Date(Date.UTC(y, m + offset, 0)).getUTCDate();
    return toIso(Date.UTC(y, m - 1 + offset, Math.min(day, last)));
  };
  const billedOn = onDay(0, billingDay);
  const sameMonth = onDay(0, dueDay);
  return { billedOn, dueDate: sameMonth >= billedOn ? sameMonth : onDay(1, dueDay) };
}

/** Instant the deadline passes: 00:00 MYT on the day after the due date. */
export function deadlineAt(dueDate: string): number {
  return Date.parse(dueDate) + DAY_MS - MYT_MS;
}

/** "5 hari lagi" · "Tamat hari ini" · "Lewat 6 hari" */
export function relativeDeadline(dueDate: string, today: string): string {
  const d = dayDiff(dueDate, today);
  if (d > 0) return `${d} hari lagi`;
  if (d === 0) return "Tamat hari ini";
  return `Lewat ${-d} hari`;
}
/** "Tamat 20 Nov · 5 hari lagi" · "Tamat hari ini (15 Nov)" · "Lewat 8 hari (tamat 7 Nov)" */
export function dueText(dueDate: string, today: string): string {
  const d = dayDiff(dueDate, today);
  if (d > 0) return `Tamat ${shortDate(dueDate)} · ${d} hari lagi`;
  if (d === 0) return `Tamat hari ini (${shortDate(dueDate)})`;
  return `Lewat ${-d} hari (tamat ${shortDate(dueDate)})`;
}
