"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { GOOGLE_CLIENT_ID, loadGoogleScript } from "@/lib/google-id";
import { signInWithGoogle, useSessionStatus } from "@/lib/session";

/** Pages with their own sign-in (or no need for one): no One Tap box there. */
const SKIP = /^\/(login|register|verify-email|forgot-password|reset-password|checkout)/;

/**
 * Google One Tap: for visitors who aren't signed in, Google's small "Continue as …" box in the
 * corner. One tap signs them in (or creates their account) and the page carries on.
 * Google decides when it shows: not if they're signed out of Google, and less often after they close it.
 * The same sign-in works on rezlify.com and meet.rezlify.com.
 */
export function GoogleOneTap() {
  const status = useSessionStatus();
  const path = usePathname();
  const router = useRouter();
  const asked = useRef(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || status !== "guest" || asked.current || SKIP.test(path)) return;
    asked.current = true;
    let cancelled = false;

    loadGoogleScript()
      .then((google) => {
        if (cancelled) return;
        google.initialize({
          client_id: GOOGLE_CLIENT_ID as string,
          callback: async ({ credential }) => {
            try {
              await signInWithGoogle(credential);
              // Pages drawn on the server (prices, "Your ad"…) pick up the signed-in view.
              router.refresh();
            } catch {
              /* e.g. a suspended account: they can still sign in on the sign-in page and see why */
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
          context: "signin",
          itp_support: true,
          use_fedcm_for_prompt: true,
        });
        google.prompt();
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [status, path, router]);

  // Signed in some other way while the box was up: put it away.
  useEffect(() => {
    if (status === "authenticated") window.google?.accounts.id.cancel();
  }, [status]);

  return null;
}
