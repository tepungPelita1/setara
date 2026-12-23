// Display helpers for people. Avatar fills come from DESIGN.md colors.occupant, assigned by
// join order and kept for life.
import type { Occupant } from "@/lib/data/types";

/** First name, e.g. "Hai, Amin". */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0];
}

const PARTICLES = new Set(["bin", "binti", "a/l", "a/p", "anak"]);
/**
 * Short names that are unique in the house: the first name, plus more words only when two
 * people share it. Returns a map by occupant id.
 */
export function shortNames(occupants: Pick<Occupant, "id" | "fullName">[]): Record<string, string> {
  const words = occupants.map((o) => {
    const all = o.fullName.trim().split(/\s+/);
    const cut = all.findIndex((w) => PARTICLES.has(w.toLowerCase()));
    return { id: o.id, all, given: cut > 0 ? all.slice(0, cut) : all };
  });
  const out: Record<string, string> = {};
  for (const w of words) {
    const clash = words.some((x) => x.id !== w.id && x.given[0].toLowerCase() === w.given[0].toLowerCase());
    out[w.id] = clash ? (w.given.length > 1 ? w.given.join(" ") : w.all.join(" ")) : w.given[0];
  }
  return out;
}

export function initials(name: string): string {
  const given = name.trim().split(/\s+/).filter((w) => !PARTICLES.has(w.toLowerCase()));
  return given.map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

/** CSS variable for an occupant's avatar, defined in globals.css. */
export function occupantColor(displayOrder: number): string {
  return `var(--occupant-${((displayOrder - 1) % 8) + 1})`;
}
