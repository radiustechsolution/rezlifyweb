"use client";

import { useEffect, useSyncExternalStore } from "react";
import { detectNearState, useNearState } from "@/lib/near-you";
import { useSession, useSessionStatus } from "@/lib/session";

/** The town a visitor picked, kept on this device as "state|Town". */
const KEY = "rz_town";
const listeners = new Set<() => void>();

const read = () => {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export function setViewerTown(state: string, town: string) {
  try {
    window.localStorage.setItem(KEY, `${state}|${town}`);
  } catch {
    /* private mode */
  }
  listeners.forEach((l) => l());
}

/**
 * Where the visitor is, for sponsored ads: a state they picked wins, then their profile, then our guess.
 * The town comes from their pick or their profile. `ready` is false until we know whether they're signed in.
 */
export function useViewerPlace(): { ready: boolean; state: string; town: string } {
  const near = useNearState();
  const user = useSession();
  const status = useSessionStatus();
  const picked = useSyncExternalStore(subscribe, read, () => "");

  useEffect(() => {
    void detectNearState();
  }, []);

  const state = (near && !near.detected ? near.slug : (user?.state ?? near?.slug)) ?? "";
  const [pickedState, pickedTown] = picked.split("|");
  const town = pickedState === state && pickedTown ? pickedTown : user?.state === state ? (user?.city ?? "") : "";

  return { ready: status !== "loading", state, town };
}
