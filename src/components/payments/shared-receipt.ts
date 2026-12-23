/** A receipt the Android share target already stored for this occupant. */
export type SharedReceipt = { path: string; url: string; isPdf: boolean };

/** `?resit=` comes from the address bar, so only a plain file in the occupant's own folder counts. */
export function isOwnReceiptPath(path: unknown, occupantId: string): path is string {
  return typeof path === "string" && path.startsWith(`${occupantId}/`) && /^[\w-]+\.\w+$/.test(path.slice(occupantId.length + 1));
}
