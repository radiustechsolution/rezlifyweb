/**
 * A clear, specific message when sending something fails: offline, a slow or broken upload,
 * files too big, signed out, too many tries, the server being updated, or a problem on our side.
 * People should know whether to wait, fix something, or contact us, and that it isn't their fault
 * when it isn't.
 */

type Failure = {
  /** HTTP status, when a response came back. */
  status?: number;
  /** What fetch threw (no response at all). */
  error?: unknown;
  /** The API's own message, when it sent one. */
  message?: string | null;
  /** Size of what was being uploaded, in MB (for upload problems). */
  uploadMb?: number;
};

const mb = (n: number) => (n < 1 ? `${Math.round(n * 1024)}KB` : `${n.toFixed(1)}MB`);

export function failureMessage({ status, error, message, uploadMb = 0 }: Failure): string {
  const stamp = new Date().toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" });

  // No response at all.
  if (status === undefined) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return "You're offline. Turn on mobile data or Wi-Fi, then tap the button again. Everything you filled in is still here.";
    }
    if (error instanceof DOMException && (error.name === "AbortError" || error.name === "TimeoutError")) {
      return `This took too long, so we stopped${uploadMb > 1 ? ` (sending ${mb(uploadMb)} of photos)` : ""}. Your connection may be slow. Try again on Wi-Fi or a stronger signal.`;
    }
    if (uploadMb > 2) {
      return `The upload stopped part-way (${mb(uploadMb)} of photos). This usually means a weak connection. Try again on Wi-Fi or a stronger signal, or remove a photo or two.`;
    }
    return "We couldn't reach Rezlify. Check that your internet is working and try again. If it keeps happening, our server may be busy: wait a minute and try again.";
  }

  switch (status) {
    case 401:
      return "You've been signed out. Sign in again in another tab, then come back and tap the button again. What you filled in is still here.";
    case 403:
      return message || "Your account can't do this. If you think that's wrong, contact support.";
    case 404:
      return message || "We couldn't find what you were sending this to. Refresh the page and try again.";
    case 408:
      return "This took too long. Your connection may be slow. Try again on a stronger signal.";
    case 413:
      return `Your files are too large to send together${uploadMb ? ` (${mb(uploadMb)})` : ""}. Remove a photo or two, or use smaller photos, and try again.`;
    case 419:
      return "This page was open too long. Refresh it and try again.";
    case 429:
      return message || "Too many tries in a short time. Wait a minute, then try again.";
    case 503:
      return "Rezlify is being updated right now. Wait a minute and try again. What you filled in is still here.";
  }
  if (status >= 500) {
    return `Something went wrong on our side (error ${status}). It's not your fault. Try again in a minute. If it keeps happening, contact support and mention error ${status} at ${stamp}.`;
  }
  return message || "We couldn't send this. Please check what you entered and try again.";
}
