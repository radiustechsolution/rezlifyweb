"use client";

import { useSyncExternalStore } from "react";
import { studioHref } from "./studio-host";

/**
 * Team access. Working on someone else's account is two cookies: whose it is (sent to the API as "X-Team", which
 * checks it every time) and what to call it on screen. The second only changes what is shown.
 */
const TEAM = "rz_team";
const AS = "rz_team_as";
const ID = /^[0-9A-Za-z]{26}$/;

export type TeamRole = "manager" | "editor" | "door";

export const ROLE_NAMES: Record<TeamRole, string> = { manager: "Manager", editor: "Editor", door: "Door staff" };

export const ROLE_CAN: Record<TeamRole, string> = {
  manager: "Runs events, forms, websites and orders, and sees guests. No payouts, refunds or paying.",
  editor: "Changes websites, forms and event pages. No guests, orders or money.",
  door: "Checks tickets at the door once the door link is turned on for an event.",
};

export type ActingAs = { ownerId: string; ownerName: string; role: TeamRole };

export type TeamData = {
  members: { id: number; email: string; name: string | null; role: TeamRole; joined: boolean; twoStep: boolean }[];
  limit: number;
  invites: { id: number; ownerId: string; ownerName: string; role: TeamRole }[];
  teams: { id: number; ownerId: string; ownerName: string; role: TeamRole }[];
  emailVerified: boolean;
  twoStep: boolean;
};

export type TeamDoor = { title: string; ownerName: string; startsAt: string | null; doorToken: string | null };

const read = (name: string) => document.cookie.split("; ").find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? "";

let cached: { raw: string; value: ActingAs | null } = { raw: "", value: null };

/** Whose account is being worked on, or null for the person's own. */
export function actingAs(): ActingAs | null {
  if (typeof document === "undefined") return null;
  const raw = `${read(TEAM)}|${read(AS)}`;
  if (raw !== cached.raw) {
    const ownerId = read(TEAM);
    const [role, ...name] = decodeURIComponent(read(AS)).split("|");
    const value = ID.test(ownerId) && (role === "manager" || role === "editor") ? { ownerId, role: role as TeamRole, ownerName: name.join("|") || "your team" } : null;
    cached = { raw, value };
  }
  return cached.value;
}

const listeners = new Set<() => void>();

export function useActingAs(): ActingAs | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    actingAs,
    () => null,
  );
}

function write(team: ActingAs | null) {
  const keep = "path=/; samesite=lax";
  document.cookie = team ? `${TEAM}=${team.ownerId}; ${keep}; max-age=31536000` : `${TEAM}=; ${keep}; max-age=0`;
  document.cookie = team ? `${AS}=${encodeURIComponent(`${team.role}|${team.ownerName}`)}; ${keep}; max-age=31536000` : `${AS}=; ${keep}; max-age=0`;
  // The website that was open belongs to the other account.
  document.cookie = `rz_site=; ${keep}; max-age=0`;
}

/** Start working on a team's account (or go back to your own), then open the Studio home afresh. */
export function switchTo(team: ActingAs | null, page = "/studio") {
  write(team);
  listeners.forEach((l) => l());
  window.location.assign(studioHref(page));
}

/** Keep what is on screen in step with the role the owner has set since. */
export function syncActing(data: TeamData) {
  const now = actingAs();
  if (!now) return;
  const team = data.teams.find((t) => t.ownerId === now.ownerId);
  if (!team || team.role === "door") return switchTo(null, "/account/team");
  if (team.role !== now.role || team.ownerName !== now.ownerName) {
    write({ ownerId: team.ownerId, ownerName: team.ownerName, role: team.role });
    listeners.forEach((l) => l());
  }
}

async function call<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(path, { method, headers: body ? { "Content-Type": "application/json", Accept: "application/json" } : { Accept: "application/json" }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const first = Object.values((data?.errors ?? {}) as Record<string, string[]>)[0]?.[0];
    throw new Error(first ?? data?.message ?? "Something went wrong. Please try again.");
  }
  return data as T;
}

type RawTeam = { id: number; owner_id: string; owner_name: string; role: TeamRole };

export async function fetchTeam(): Promise<TeamData> {
  const { data } = await call<{ data: Record<string, unknown> }>("/api/me/team");
  const team = (t: RawTeam) => ({ id: t.id, ownerId: t.owner_id, ownerName: t.owner_name, role: t.role });
  return {
    members: (data.members as { id: number; email: string; name: string | null; role: TeamRole; joined: boolean; two_step: boolean }[]).map((m) => ({ ...m, twoStep: m.two_step })),
    limit: data.limit as number,
    invites: (data.invites as RawTeam[]).map(team),
    teams: (data.teams as RawTeam[]).map(team),
    emailVerified: data.email_verified as boolean,
    twoStep: data.two_step as boolean,
  };
}

export async function fetchTeamDoors(): Promise<TeamDoor[]> {
  const { data } = await call<{ data: { title: string; owner_name: string; starts_at: string | null; door_token: string | null }[] }>("/api/me/team/doors");
  return data.map((d) => ({ title: d.title, ownerName: d.owner_name, startsAt: d.starts_at, doorToken: d.door_token }));
}

export const inviteMember = (email: string, role: TeamRole) => call("/api/me/team", "POST", { email, role });
export const setMemberRole = (id: number, role: TeamRole) => call(`/api/me/team/${id}`, "PATCH", { role });
export const removeMember = (id: number) => call(`/api/me/team/${id}`, "DELETE");
export const acceptInvite = (id: number) => call(`/api/me/team/invites/${id}/accept`, "POST");
export const leaveTeam = (id: number) => call(`/api/me/team/memberships/${id}`, "DELETE");
export const sendSettingCode = () => call<{ challenge: string; email: string }>("/api/me/two-step/code", "POST");
export const setTwoStep = (on: boolean, challenge: string, code: string) => call("/api/me/two-step", "PUT", { on, challenge, code });
