"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChatAvatar } from "@/components/chat/ChatAvatar";
import {
  canRecord,
  canShareScreen,
  endMeeting,
  fetchMeeting,
  getLocalMedia,
  joinMeeting,
  leaveMeeting,
  MeetingError,
  meetingsAvailable,
  meetingUrl,
  MeetingRoom,
  type MeetingInfo,
  type Peer,
  type RoomState,
} from "@/lib/meetings";
import { useSession, useSessionStatus } from "@/lib/session";
import { cn } from "@/lib/utils";

/** /meet/{code}: the lobby (check your camera, see who's in), then the room, then the end. */
export function MeetingPage({ code }: { code: string }) {
  const session = useSessionStatus();
  const user = useSession();
  const [info, setInfo] = useState<MeetingInfo | null>(null);
  const [error, setError] = useState("");
  const [room, setRoom] = useState<MeetingRoom | null>(null);

  const load = useCallback(async () => {
    try {
      setInfo(await fetchMeeting(code));
    } catch (e) {
      setError(e instanceof MeetingError && e.status === 404 ? "We couldn't find this meeting. Check the link." : e instanceof Error ? e.message : "Something went wrong.");
    }
  }, [code]);

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent(`/meet/${code}`)}`);
    if (session === "authenticated") void load();
  }, [session, code, load]);

  if (error) return <Notice title="Meeting not found" text={error} />;
  if (!info || !user) return <p className="container-x py-10 text-sm text-muted">Loading…</p>;
  if (room) return <Room room={room} info={info} onClose={() => setRoom(null)} />;
  if (!info.live) return <Notice title="This meeting has ended" text="Ask whoever shared the link to start a new one." />;

  return <Lobby info={info} me={{ id: user.id, name: user.name, avatarUrl: user.avatarUrl }} onJoined={setRoom} />;
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <div className="container-x py-16 text-center">
      <h1 className="text-xl font-extrabold">{title}</h1>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{text}</p>
      <Link href="/meet" className="mt-5 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
        Your meetings
      </Link>
    </div>
  );
}

/* ---------------------------------- lobby ---------------------------------- */

function Lobby({ info, me, onJoined }: { info: MeetingInfo; me: { id: string; name: string; avatarUrl: string | null }; onJoined: (r: MeetingRoom) => void }) {
  const [media, setMedia] = useState<{ stream: MediaStream; hasCam: boolean; hasMic: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const supported = meetingsAvailable();
  const handedOff = useRef(false);

  useEffect(() => {
    if (!supported) return;
    let alive = true;
    void getLocalMedia().then((m) => {
      if (alive) setMedia(m);
      else m.stream.getTracks().forEach((t) => t.stop());
    });
    return () => {
      alive = false;
    };
  }, [supported]);

  // Stop the preview camera if they leave the lobby without joining.
  useEffect(() => () => {
    if (!handedOff.current) media?.stream.getTracks().forEach((t) => t.stop());
  }, [media]);

  useEffect(() => {
    if (video.current && media) video.current.srcObject = media.stream;
  }, [media]);

  async function join() {
    if (!media) return;
    setBusy(true);
    setError("");
    try {
      const res = await joinMeeting(info.code);
      const room = new MeetingRoom(res.data, me, media.stream, res.iceServers, media);
      handedOff.current = true;
      onJoined(room);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't join. Please try again.");
      setBusy(false);
    }
  }

  const others = info.people.filter((p) => p.id !== me.id);

  return (
    <div className="container-x py-6 sm:py-10">
      <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
        <div className="relative aspect-video overflow-hidden rounded-[22px] bg-ink">
          {media?.hasCam ? (
            <video ref={video} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-white/70">
              <ChatAvatar name={me.name} url={me.avatarUrl} className="h-20 w-20 text-2xl" />
              <p className="text-sm">{!supported ? "Your browser can't do video meetings" : media ? "No camera. You can still talk and listen." : "Starting your camera…"}</p>
            </div>
          )}
          {media && !media.hasMic ? (
            <p className="absolute inset-x-3 bottom-3 rounded-lg bg-black/60 px-3 py-2 text-center text-xs text-white">
              We can&apos;t use your microphone. Allow it in your browser&apos;s site settings so people can hear you.
            </p>
          ) : null}
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Video meeting</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em]">{info.title ?? `${info.host.name}'s meeting`}</h1>
          <p className="mt-1 text-sm text-muted">
            {info.isHost ? "You started this meeting." : `Started by ${info.host.name}.`} Up to {info.maxPeople} people
            {info.status === "live" && info.endsAt ? `, ends ${new Date(info.endsAt).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" })}` : `, ${info.minutes} minutes`}.
          </p>

          <div className="mt-4 flex items-center gap-2">
            {others.length ? (
              <>
                <div className="flex -space-x-2">
                  {others.map((p) => (
                    <ChatAvatar key={p.id} name={p.name ?? ""} url={p.avatarUrl} className="h-8 w-8 text-xs ring-2 ring-paper" />
                  ))}
                </div>
                <span className="text-sm text-ink-3">
                  {others.map((p) => p.name).join(", ")} {others.length === 1 ? "is" : "are"} in
                </span>
              </>
            ) : (
              <span className="text-sm text-muted">Nobody else is in yet.</span>
            )}
          </div>

          {info.youAreIn ? (
            <p className="mt-4 rounded-xl bg-sand px-4 py-3 text-sm text-ink-3">
              You&apos;re already in this meeting, maybe in another tab or on another device. Joining here moves you here and closes it there.
            </p>
          ) : null}
          {info.full ? (
            <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">This meeting is full ({info.maxPeople} people). Try again if someone leaves.</p>
          ) : (
            <button
              type="button"
              disabled={!media || busy || !supported}
              onClick={() => void join()}
              className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-ink px-6 text-[15px] font-semibold text-white hover:bg-ink-3 disabled:opacity-60 sm:w-auto"
            >
              {busy ? "Joining…" : info.youAreIn ? "Move here and join" : "Join meeting"}
            </button>
          )}
          {error ? <p className="mt-3 text-sm font-medium text-danger-600">{error}</p> : null}
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Video goes straight between the people in the meeting. Rezlify doesn&apos;t record it. Be kind, and keep payments on Rezlify.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- room ---------------------------------- */

function useRoom(room: MeetingRoom): RoomState {
  return useSyncExternalStore(
    (l) => room.subscribe(l),
    () => room.state,
    () => room.state,
  );
}

function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function Room({ room, info, onClose }: { room: MeetingRoom; info: MeetingInfo; onClose: () => void }) {
  const s = useRoom(room);
  const user = useSession();
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const warned = useRef(false);
  const [warning, setWarning] = useState(false);

  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    room.open();
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    // Not after it ended here (e.g. moved to another tab): that would take you out there too.
    const bye = () => room.state.phase !== "ended" && leaveMeeting(info.code);
    window.addEventListener("pagehide", bye);
    return () => {
      mounted.current = false;
      window.clearInterval(t);
      window.removeEventListener("pagehide", bye);
      // Leaving the page (e.g. the back button) leaves the meeting. Checked a moment later,
      // because React briefly unmounts and remounts while developing.
      window.setTimeout(() => {
        if (!mounted.current && room.state.phase !== "ended") {
          leaveMeeting(info.code);
          room.finish();
        }
      }, 0);
    };
  }, [room, info.code]);

  const left = s.endsAt ? new Date(s.endsAt).getTime() - now : null;

  // A heads-up at 5 minutes; at zero, close here too (the server ends it for everyone).
  useEffect(() => {
    if (left === null || s.phase === "ended") return;
    if (left <= 5 * 60_000 && !warned.current) {
      warned.current = true;
      setWarning(true);
      window.setTimeout(() => setWarning(false), 12_000);
    }
    if (left <= 0) room.finish("Time's up. The meeting has ended.");
  }, [left, s.phase, room]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(meetingUrl(info.code));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* not allowed */
    }
  }

  function leave() {
    leaveMeeting(info.code);
    room.finish("You left the meeting.");
  }

  async function endForAll() {
    await endMeeting(info.code).catch(() => undefined);
    room.finish("You ended the meeting for everyone.");
  }

  if (s.phase === "ended") {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0E1211] px-6 text-center text-white">
        <div>
          <p className="text-xl font-extrabold">{s.endedText ?? "The meeting has ended."}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {info.booking ? (
              <Link href="/account/bookings" className="inline-flex h-11 items-center rounded-[10px] bg-white px-5 text-sm font-semibold text-ink">
                Back to the booking
              </Link>
            ) : null}
            <Link href="/meet" onClick={onClose} className="inline-flex h-11 items-center rounded-[10px] border border-white/25 px-5 text-sm font-semibold">
              Your meetings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sharer = s.screen ? "me" : s.peers.find((p) => p.screen)?.id ?? null;
  const tiles: { key: string; peer: Peer | null }[] = [{ key: "me", peer: null }, ...s.peers.map((p) => ({ key: p.id, peer: p }))];
  const count = tiles.length;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#0E1211] text-white">
      {/* Top bar */}
      <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{info.title ?? `${info.host.name}'s meeting`}</p>
          <p className="text-xs text-white/60">
            {count} of {info.maxPeople} in · {s.phase === "connecting" ? "Connecting…" : s.endsAt ? "Live" : "Waiting for others"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {left !== null ? (
            <span className={cn("rounded-full px-3 py-1.5 text-sm font-bold tabular-nums", left <= 5 * 60_000 ? "bg-amber-400 text-ink" : "bg-white/10")}>{clock(left)}</span>
          ) : (
            <span className="hidden rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80 sm:inline">The clock starts when someone joins</span>
          )}
          <button type="button" onClick={() => void copy()} className="inline-flex h-9 items-center rounded-full bg-white/10 px-3.5 text-xs font-semibold hover:bg-white/20">
            {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
      </header>

      {s.recording || s.peers.some((p) => p.recording) ? (
        <p className="mx-4 mb-2 flex items-center justify-center gap-2 rounded-xl bg-danger-600/90 px-4 py-2 text-center text-xs font-semibold sm:mx-6">
          <span className="h-2 w-2 animate-pulse rounded-full bg-white" aria-hidden />
          {s.recording
            ? "You're recording this meeting. Everyone can see this."
            : `${s.peers.filter((p) => p.recording).map((p) => p.name).join(" and ")} ${s.peers.filter((p) => p.recording).length === 1 ? "is" : "are"} recording this meeting.`}
        </p>
      ) : null}
      {warning ? (
        <p role="status" className="mx-4 mb-2 rounded-xl bg-amber-400 px-4 py-2.5 text-center text-sm font-semibold text-ink sm:mx-6">
          5 minutes left. The meeting ends for everyone at 0:00.
        </p>
      ) : null}
      {s.error ? <p className="mx-4 mb-2 rounded-xl bg-danger-600 px-4 py-2.5 text-center text-sm font-semibold sm:mx-6">{s.error}</p> : null}

      {/* Videos */}
      <main className="min-h-0 flex-1 px-3 pb-3 sm:px-6">
        {sharer ? (
          <div className="flex h-full flex-col gap-3 lg:flex-row">
            <div className="min-h-0 flex-1">
              {sharer === "me" ? (
                <VideoBox stream={room.screenStream} label="Your screen" muted contain />
              ) : (
                <PeerTile peer={s.peers.find((p) => p.id === sharer)!} contain />
              )}
            </div>
            <div className="flex shrink-0 gap-3 overflow-x-auto lg:w-56 lg:flex-col">
              {tiles
                .filter((t) => t.key !== sharer)
                .map((t) => (
                  <div key={t.key} className="aspect-video w-44 shrink-0 lg:w-full">
                    {t.peer ? <PeerTile peer={t.peer} /> : <MeTile room={room} s={s} name={user?.name ?? "You"} avatarUrl={user?.avatarUrl ?? null} />}
                  </div>
                ))}
            </div>
          </div>
        ) : (
          <div className={cn("grid h-full gap-3", count === 1 ? "grid-cols-1" : count === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-2", count > 2 && "grid-rows-2")}>
            {tiles.map((t) => (
              <div key={t.key} className="min-h-0">
                {t.peer ? <PeerTile peer={t.peer} /> : <MeTile room={room} s={s} name={user?.name ?? "You"} avatarUrl={user?.avatarUrl ?? null} />}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Controls */}
      <footer className="flex items-center justify-center gap-2.5 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-1 sm:gap-3">
        <RoundButton on={s.mic} disabled={!s.hasMic} label={s.mic ? "Mute" : "Unmute"} onClick={() => room.toggleMic()}>
          {s.mic ? <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3" /> : <path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.9-.7M5 11a7 7 0 0 0 11.9 5M19 11a7 7 0 0 1-.6 2.8M12 18v3M3 3l18 18" />}
        </RoundButton>
        <RoundButton on={s.cam} disabled={!s.hasCam || s.screen} label={s.screen ? "Camera is off while you share your screen" : s.cam ? "Turn camera off" : "Turn camera on"} onClick={() => room.toggleCam()}>
          {s.cam ? <path d="M3 7h12v10H3zM15 10l6-3v10l-6-3" /> : <path d="M15 10l6-3v10l-6-3M3 7h5M15 13.5V17H6M3 3l18 18M3 7v10h3" />}
        </RoundButton>
        {canShareScreen() ? (
          <RoundButton on={!s.screen} highlight={s.screen} label={s.screen ? "Stop sharing" : "Share your screen"} onClick={() => void room.shareScreen()}>
            <path d="M3 5h18v11H3zM8 20h8M12 16v4M9 11l3-3 3 3M12 8v6" />
          </RoundButton>
        ) : null}
        {canRecord() ? (
          <RoundButton on={!s.recording} highlight={s.recording} label={s.recording ? "Stop recording (the file downloads)" : "Record this meeting"} onClick={() => (s.recording ? room.stopRecording() : void room.startRecording())}>
            {s.recording ? <path d="M8 8h8v8H8z" /> : <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" fill="currentColor" /></>}
          </RoundButton>
        ) : null}
        <button type="button" onClick={leave} className="inline-flex h-12 items-center rounded-full bg-danger-600 px-5 text-sm font-semibold hover:bg-danger-600/90">
          Leave
        </button>
        {info.isHost ? (
          confirmEnd ? (
            <button type="button" onClick={() => void endForAll()} className="inline-flex h-12 items-center rounded-full bg-white px-4 text-sm font-semibold text-ink">
              Yes, end for all
            </button>
          ) : (
            <button type="button" onClick={() => setConfirmEnd(true)} className="hidden h-12 items-center rounded-full border border-white/25 px-4 text-sm font-semibold sm:inline-flex">
              End for all
            </button>
          )
        ) : null}
      </footer>
    </div>
  );
}

function RoundButton({ on, disabled, highlight, label, onClick, children }: { on: boolean; disabled?: boolean; highlight?: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-12 w-12 items-center justify-center rounded-full transition-colors disabled:opacity-40",
        highlight ? "bg-brand-500 text-white" : on ? "bg-white/10 hover:bg-white/20" : "bg-white text-ink",
      )}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </button>
  );
}

function VideoBox({ stream, label, muted = false, mirror = false, contain = false }: { stream: MediaStream | null; label: string; muted?: boolean; mirror?: boolean; contain?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-white/5">
      <video ref={ref} autoPlay playsInline muted={muted} className={cn("h-full w-full", contain ? "object-contain" : "object-cover", mirror && "-scale-x-100")} />
      <span className="absolute bottom-2 left-2 rounded-md bg-black/55 px-2 py-0.5 text-xs font-semibold">{label}</span>
    </div>
  );
}

function Placeholder({ name, avatarUrl, note }: { name: string; avatarUrl: string | null; note?: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-2xl bg-white/5">
      <ChatAvatar name={name} url={avatarUrl} className="h-16 w-16 text-xl" />
      {note ? <p className="text-xs text-white/60">{note}</p> : null}
    </div>
  );
}

function MicOff() {
  return (
    <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55" title="Muted">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.9-.7M5 11a7 7 0 0 0 11.9 5M3 3l18 18" />
      </svg>
    </span>
  );
}

function MeTile({ room, s, name, avatarUrl }: { room: MeetingRoom; s: RoomState; name: string; avatarUrl: string | null }) {
  return (
    <div className="relative h-full w-full">
      {s.cam && s.hasCam ? <VideoBox stream={room.local} label="You" muted mirror /> : <Placeholder name={name} avatarUrl={avatarUrl} note="You" />}
      {!s.mic ? <MicOff /> : null}
    </div>
  );
}

function PeerTile({ peer: p, contain = false }: { peer: Peer; contain?: boolean }) {
  const connecting = p.connection === "new" || p.connection === "connecting";
  const showVideo = p.stream && (p.cam || p.screen);
  return (
    <div className="relative h-full w-full">
      {showVideo ? (
        <VideoBox stream={p.stream} label={p.screen ? `${p.name}'s screen` : (p.name ?? "")} contain={contain || p.screen} />
      ) : (
        <>
          <Placeholder name={p.name ?? ""} avatarUrl={p.avatarUrl} note={connecting ? "Connecting…" : p.name ?? undefined} />
          {/* Keep their sound playing even with their camera off. */}
          {p.stream ? <AudioOnly stream={p.stream} /> : null}
        </>
      )}
      {!p.mic ? <MicOff /> : null}
    </div>
  );
}

function AudioOnly({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (ref.current && ref.current.srcObject !== stream) ref.current.srcObject = stream;
  }, [stream]);
  return <audio ref={ref} autoPlay />;
}
