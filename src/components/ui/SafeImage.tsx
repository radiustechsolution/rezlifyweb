"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

/**
 * next/image that shows a fallback (initials, an icon…) instead of a broken-image box
 * when the photo can't load: deleted file, expired link, blocked host.
 */
export function SafeImage({ fallback, src, ...props }: ImageProps & { fallback: React.ReactNode }) {
  const [failedSrc, setFailedSrc] = useState<ImageProps["src"] | null>(null);
  if (!src || failedSrc === src) return <>{fallback}</>;
  // eslint-disable-next-line jsx-a11y/alt-text
  return <Image {...props} src={src} onError={() => setFailedSrc(src)} />;
}
