"use client";

import { useSyncExternalStore } from "react";
import type { SessionUser } from "./session";

/** A sign-in waiting for its emailed code. The box that asks for it is in the root layout. */
export type CodeAsk = { challenge: string; email: string; done: (user: SessionUser) => void; cancel: () => void };

let asking: CodeAsk | null = null;
const listeners = new Set<() => void>();

function set(next: CodeAsk | null) {
  asking = next;
  listeners.forEach((l) => l());
}

export function askForCode(challenge: string, email: string): Promise<SessionUser> {
  return new Promise((resolve, reject) => {
    set({
      challenge,
      email,
      done: (user) => {
        set(null);
        resolve(user);
      },
      cancel: () => {
        set(null);
        reject(new Error("cancelled"));
      },
    });
  });
}

export function useCodeAsk(): CodeAsk | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => asking,
    () => null,
  );
}
