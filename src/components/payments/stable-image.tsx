"use client";

import { useState } from "react";

/**
 * Image from a signed URL. The page re-reads every 30 s and each read signs a new URL, which
 * would reload the picture mid-scan, so the first URL is kept until it fails.
 * Give it `key={path}` so a different file starts over.
 */
export function StableImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [current, setCurrent] = useState(src);
  // eslint-disable-next-line @next/next/no-img-element -- private, short-lived URL; must not go through the image cache
  return <img src={current} alt={alt} className={className} onError={() => setCurrent(src)} />;
}
