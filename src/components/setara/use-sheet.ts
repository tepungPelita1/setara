"use client";

import { useLayoutEffect, useState } from "react";

/**
 * Open state for a drawer or dialog. Next keeps a visited page's state after navigating
 * away, so it closes when the page is hidden; otherwise it would still be open on return.
 */
export function useSheet() {
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => () => setOpen(false), []);
  return [open, setOpen] as const;
}
