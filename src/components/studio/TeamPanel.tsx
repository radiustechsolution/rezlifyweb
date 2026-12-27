"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BuilderLoading } from "@/components/website/builder/BuilderLoading";
import { btn, card, input, primary, problem } from "@/components/events/ui";
import { doorAddress } from "@/lib/events-host";
import { useSessionStatus } from "@/lib/session";
import { studioHref } from "@/lib/studio-host";
import {
  ROLE_CAN, ROLE_NAMES, acceptInvite, actingAs, fetchTeam, fetchTeamDoors, inviteMember, leaveTeam, removeMember, sendSettingCode,
  setMemberRole, setTwoStep, switchTo, type TeamData, type TeamDoor, type TeamRole,
} from "@/lib/team";

const ROLES = Object.keys(ROLE_NAMES) as TeamRole[];
const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));

/** Studio → Team: who works with you, the teams you work on, and the sign-in code. Always about your own account. */
export function TeamPanel() {
  const session = useSessionStatus();
  const [data, setData] = useState<TeamData | null>(null);
  const [doors, setDoors] = useState<TeamDoor[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("editor");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const team = await fetchTeam();
    setData(team);
    setDoors(team.teams.some((t) => t.role !== "editor") ? await fetchTeamDoors() : []);
  }, []);

  useEffect(() => {
    if (session === "guest") window.location.replace(`${studioHref("/studio/login")}?next=${encodeURIComponent("/account/team")}`);
    if (session !== "authenticated") return;
    const timer = window.setTimeout(() => void load().catch((e) => setError(problem(e))), 0);
    return () => window.clearTimeout(timer);
  }, [session, load]);

  async function run(work: () => Promise<unknown>, said = "") {
    setBusy(true);
    setError("");
    setNote("");
    try {
      await work();
      await load();
      setNote(said);
      return true;
    } catch (e) {
      setError(problem(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (!data) return error ? <p role="alert" className="text-center text-sm text-muted">{error}</p> : <BuilderLoading label="Opening your team…" />;

  async function invite(e: FormEvent) {
    e.preventDefault();
    if (await run(() => inviteMember(email, role), `Invite sent to ${email}.`)) setEmail("");
  }

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="m-0 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Team</h1>
        <p className="m-0 mt-1 text-sm text-muted">Let people help with your events and websites without giving them your password.</p>
      </div>
      {note && <p role="status" className="m-0 rounded-[12px] bg-brand-500/10 px-4 py-3 text-sm font-bold">{note}</p>}
      {error && <p role="alert" className="m-0 text-sm font-bold text-red-600">{error}</p>}
      {!data.emailVerified && (
        <p className="m-0 rounded-[12px] border border-line-strong px-4 py-3 text-sm font-bold">
          Confirm your email address to invite people or join a team. <a href="/verify-email?next=%2Faccount%2Fteam" className="underline">Confirm it now</a>
        </p>
      )}

      {data.invites.map((i) => (
        <section key={i.id} className={`${card} flex flex-wrap items-center justify-between gap-3 border-brand-500`}>
          <div className="min-w-0">
            <p className="m-0 font-extrabold">{i.ownerName} invited you to their team</p>
            <p className="m-0 text-[13px] text-muted">{ROLE_NAMES[i.role]}. {ROLE_CAN[i.role]}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" disabled={busy} className={primary} onClick={() => void run(() => acceptInvite(i.id), `You joined ${i.ownerName}'s team.`)}>Accept</button>
            <button type="button" disabled={busy} className={btn} onClick={() => void run(() => leaveTeam(i.id))}>Decline</button>
          </div>
        </section>
      ))}

      {data.teams.length > 0 && (
        <section className={`${card} grid gap-3`}>
          <h2 className="m-0 text-[17px] font-extrabold">Teams you work on</h2>
          {data.teams.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <div className="min-w-0">
                <p className="m-0 font-bold">{t.ownerName}</p>
                <p className="m-0 text-[13px] text-muted">{ROLE_NAMES[t.role]}. {ROLE_CAN[t.role]}</p>
              </div>
              <div className="flex gap-2">
                {t.role !== "door" && (actingAs()?.ownerId === t.ownerId
                  ? <button type="button" className={btn} onClick={() => switchTo(null, "/account/team")}>Back to my own</button>
                  : <button type="button" className={primary} onClick={() => switchTo({ ownerId: t.ownerId, ownerName: t.ownerName, role: t.role })}>Open their account</button>)}
                <button type="button" disabled={busy} className={btn} onClick={() => { if (window.confirm(`Leave ${t.ownerName}'s team?`)) { const mine = actingAs()?.ownerId === t.ownerId; void run(() => leaveTeam(t.id)).then((ok) => { if (ok && mine) switchTo(null, "/account/team"); }); } }}>Leave</button>
              </div>
            </div>
          ))}
        </section>
      )}

      {data.teams.some((t) => t.role !== "editor") && (
        <section className={`${card} grid gap-3`}>
          <h2 className="m-0 text-[17px] font-extrabold">Check tickets at the door</h2>
          {doors.length === 0 && <p className="m-0 text-sm text-muted">No events coming up.</p>}
          {doors.map((d, n) => (
            <div key={`${d.doorToken}${n}`} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
              <div className="min-w-0">
                <p className="m-0 font-bold">{d.title}</p>
                <p className="m-0 text-[13px] text-muted">{[d.ownerName, d.startsAt ? when(d.startsAt) : null].filter(Boolean).join(" · ")}</p>
              </div>
              {d.doorToken
                ? <a className={`${primary} no-underline`} href={doorAddress(d.doorToken)}>Open scanner</a>
                : <p className="m-0 text-[13px] font-bold text-muted">Ask them to make the door link</p>}
            </div>
          ))}
        </section>
      )}

      <section className={`${card} grid gap-3`}>
        <h2 className="m-0 text-[17px] font-extrabold">Your team</h2>
        <form onSubmit={invite} className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <input type="email" aria-label="Their email address" required maxLength={190} placeholder="Their email address" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          <select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value as TeamRole)} className={input}>
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}
          </select>
          <button type="submit" disabled={busy || !data.emailVerified} className={primary}>Invite</button>
        </form>
        <p className="m-0 text-[13px] text-muted"><b className="text-ink">{ROLE_NAMES[role]}:</b> {ROLE_CAN[role]} Only you can see money, send refunds, pay for things or delete an event or website.</p>
        {data.members.length === 0 && <p className="m-0 text-sm text-muted">Nobody yet.</p>}
        {data.members.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
            <div className="min-w-0">
              <p className="m-0 truncate font-bold">{m.name ?? m.email}</p>
              <p className="m-0 truncate text-[13px] text-muted">{m.name ? `${m.email} · ` : ""}{m.joined ? (m.twoStep ? "Joined, uses sign-in codes" : "Joined") : "Invited, not joined yet"}</p>
            </div>
            <div className="flex gap-2">
              <select aria-label={`Role of ${m.email}`} disabled={busy} value={m.role} onChange={(e) => void run(() => setMemberRole(m.id, e.target.value as TeamRole), "Role changed.")} className={`${input} w-auto`}>
                {ROLES.map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}
              </select>
              <button type="button" disabled={busy} className={btn} onClick={() => { if (window.confirm(`Remove ${m.name ?? m.email} from your team?`)) void run(() => removeMember(m.id), m.role === "editor" ? "Removed." : "Removed. If they have a door link, turn it off on the event too."); }}>Remove</button>
            </div>
          </div>
        ))}
      </section>

      <SignInCode on={data.twoStep} verified={data.emailVerified} onChanged={async (message) => { await load(); setNote(message); }} />
    </div>
  );
}

/** Turning the emailed sign-in code on or off takes a code too, so nobody is locked out by a wrong email. */
function SignInCode({ on, verified, onChanged }: { on: boolean; verified: boolean; onChanged: (message: string) => Promise<void> }) {
  const [asked, setAsked] = useState<{ challenge: string; email: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${card} grid gap-3`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-[17px] font-extrabold">Sign-in code {on ? "is on" : "is off"}</h2>
          <p className="m-0 text-[13px] text-muted">{on ? "Signing in with your password also asks for a code sent to your email." : "Ask for a code from your email, as well as your password, when you sign in. Turn this on if money passes through your account."}</p>
        </div>
        {!asked && <button type="button" disabled={busy || !verified} className={on ? btn : primary} onClick={() => void run(async () => { setCode(""); setAsked(await sendSettingCode()); })}>{on ? "Turn off" : "Turn on"}</button>}
      </div>
      {asked && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await setTwoStep(!on, asked.challenge, code);
              setAsked(null);
              await onChanged(on ? "Sign-in codes are off." : "Sign-in codes are on.");
            });
          }}
        >
          <p className="m-0 w-full text-sm">Enter the code we sent to {asked.email}.</p>
          <input aria-label="Code" inputMode="numeric" autoComplete="one-time-code" required pattern="\d{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className={`${input} w-36 font-mono tracking-widest`} />
          <button type="submit" disabled={busy || code.length !== 6} className={primary}>{on ? "Turn off" : "Turn on"}</button>
          <button type="button" className={btn} onClick={() => setAsked(null)}>Cancel</button>
        </form>
      )}
      {error && <p role="alert" className="m-0 text-sm font-bold text-red-600">{error}</p>}
    </section>
  );
}
