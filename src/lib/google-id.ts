"use client";

/**
 * Google Identity Services: the "Continue with Google" button and One Tap share one script.
 * NEXT_PUBLIC_GOOGLE_CLIENT_ID is the same OAuth client the API checks tokens against.
 * Every address it runs on (rezlify.com, meet.rezlify.com) must be in that client's
 * "Authorized JavaScript origins" in Google Cloud Console.
 */

export type GoogleCredentialResponse = { credential: string };

type InitConfig = {
  client_id: string;
  callback: (r: GoogleCredentialResponse) => void;
  ux_mode?: "popup" | "redirect";
  auto_select?: boolean;
  cancel_on_tap_outside?: boolean;
  context?: "signin" | "signup" | "use";
  itp_support?: boolean;
  use_fedcm_for_prompt?: boolean;
};

export type GoogleIdApi = {
  initialize: (config: InitConfig) => void;
  prompt: () => void;
  cancel: () => void;
  renderButton: (
    el: HTMLElement,
    options: { type?: "standard"; theme?: "outline" | "filled_blue" | "filled_black"; size?: "large"; text?: "continue_with" | "signin_with"; shape?: "rectangular" | "pill"; width?: number; logo_alignment?: "left" | "center" },
  ) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi } };
  }
}

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

export function loadGoogleScript(): Promise<GoogleIdApi> {
  return new Promise((resolve, reject) => {
    const ready = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error("Google sign-in didn't load")));
    if (window.google?.accounts?.id) return resolve(window.google.accounts.id);
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", ready);
      existing.addEventListener("error", () => reject(new Error("Google sign-in didn't load")));
      return;
    }
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.defer = true;
    s.onload = ready;
    s.onerror = () => reject(new Error("Google sign-in didn't load"));
    document.head.appendChild(s);
  });
}

/** Name, email and photo from Google's sign-in token (display only; the API verifies it properly). */
export function decodeGoogleToken(credential: string): { email: string; name: string; picture?: string } | null {
  try {
    const payload = credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(decodeURIComponent(escape(window.atob(payload))));
    return { email: json.email, name: json.name ?? json.given_name ?? "", picture: json.picture };
  } catch {
    return null;
  }
}
