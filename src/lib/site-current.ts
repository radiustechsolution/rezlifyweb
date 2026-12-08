"use client";

/**
 * Which of the owner's websites they are working on. A business can have several, so the choice is kept in a cookie:
 * the pages send it to the API as an "X-Site" header, and the live preview (rendered on the server) reads it too.
 */
const COOKIE = "rz_site";
const ID = /^[0-9A-Za-z]{26}$/;

export function getCurrentSite(): string | null {
  if (typeof document === "undefined") return null;
  const found = document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE}=`));
  const id = found?.slice(COOKIE.length + 1) ?? "";
  return ID.test(id) ? id : null;
}

export function setCurrentSite(id: string | null) {
  if (typeof document === "undefined") return;
  document.cookie = id && ID.test(id) ? `${COOKIE}=${id}; path=/; max-age=31536000; samesite=lax` : `${COOKIE}=; path=/; max-age=0; samesite=lax`;
}

/** The header that tells the API which website a request is about (none means the oldest). */
export function siteHeaders(): Record<string, string> {
  const id = getCurrentSite();
  return id ? { "X-Site": id } : {};
}
