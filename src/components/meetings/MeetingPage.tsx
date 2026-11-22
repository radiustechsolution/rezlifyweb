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
  meetHomePath,
  meetingUrl,
  meetLoginHref,
  MeetingRoom,
  type MeetingInfo,
  type Peer,
  type RoomState,
} from "@/lib/meetings";
import { SignInPanel } from "@/components/auth/SignInSheet";
import { MAIN_ORIGIN, onMeetHost } from "@/lib/meet-host";
import { useSession, useSessionStatus } from "@/lib/session";
import { cn } from "@/lib/utils";

/** /meet/{code}: the lobby (check your camera, choose mic and camera), then the room, then the end. */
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

  // Guests see an invitation and sign in right here; then the lobby loads.
  useEffect(() => {
    if (session === "authenticated") void load();
  }, [session, code, load]);

  if (session === "guest") return <GuestInvite code={code} />;
  if (error) return <Notice title="Meeting not found" text={error} />;
  if (!info || !user) return <p className="container-x py-10 text-sm text-muted">Loading…</p>;
  if (room) return <Room room={room} info={info} onClose={() => setRoom(null)} />;
  if (!info.live) return <Notice title="This meeting has ended" text="Ask whoever shared the link to start a new one." />;

  return <Lobby info={info} me={{ id: user.id, name: user.name, avatarUrl: user.avatarUrl }} onJoined={setRoom} />;
}

/** Opened a meeting link without being signed in: sign in here (Google is one tap), then the lobby. */
function GuestInvite({ code }: { code: string }) {
  return (
    <div className="container-x py-10 sm:py-16">
      <div className="mx-auto max-w-sm rounded-[24px] border border-line bg-card p-6 shadow-[var(--shadow-card)]">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-brand-700">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 7h12v10H3zM15 10l6-3v10l-6-3" />
          </svg>
        </span>
        <h1 className="mt-4 text-xl font-extrabold">You&apos;re invited to a video meeting</h1>
        <p className="mt-1 text-sm text-muted">
          Sign in to join meeting <span className="font-semibold text-ink">{code}</span>. It&apos;s free, and with Google there&apos;s no password to remember.
        </p>
        <div className="mt-5">
          <SignInPanel emailHref={meetLoginHref()} onSignedIn={() => undefined} />
        </div>
        <p className="mt-4 text-center text-xs text-muted">A computer works best for sharing your screen.</p>
      </div>
    </div>
  );
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <div className="container-x py-16 text-center">
      <h1 className="text-xl font-extrabold">{title}</h1>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{text}</p>
      <Link href={meetHomePath()} className="mt-5 inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
        Your meetings
      </Link>
    </div>
  );
}

/* --------------------------------- icons --------------------------------- */

const paths = {
  micOn: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3",
  micOff: "M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.9-.7M5 11a7 7 0 0 0 11.9 5M19 11a7 7 0 0 1-.6 2.8M12 18v3M3 3l18 18",
  camOn: "M3 7h12v10H3zM15 10l6-3v10l-6-3",
  camOff: "M15 10l6-3v10l-6-3M3 7h5M15 13.5V17H6M3 3l18 18M3 7v10h3",
  screen: "M3 5h18v11H3zM8 20h8M12 16v4M9 11l3-3 3 3M12 8v6",
  leave: "M4.5 14.5c4.5-4.5 10.5-4.5 15 0l-2 2.5-3-1.5v-2a9 9 0 0 0-5 0v2l-3 1.5z",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  photos: "M4 5h16v14H4zM4 15l4.5-4.5L13 15M12 13l2.5-2.5L20 16M15.5 8.5h.01",
};

/** iPhones and iPads stop the mic when the browser is minimised; Android keeps the sound going. */
const isIOS = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
const isPhone = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/.test(navigator.userAgent);

function Svg({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

/* ---------------------------------- lobby ---------------------------------- */

function Lobby({ info, me, onJoined }: { info: MeetingInfo; me: { id: string; name: string; avatarUrl: string | null }; onJoined: (r: MeetingRoom) => void }) {
  const [media, setMedia] = useState<{ stream: MediaStream; hasCam: boolean; hasMic: boolean } | null>(null);
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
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
  useEffect(
    () => () => {
      if (!handedOff.current) media?.stream.getTracks().forEach((t) => t.stop());
    },
    [media],
  );

  // The preview follows their choice.
  useEffect(() => {
    media?.stream.getVideoTracks().forEach((t) => (t.enabled = cam));
    media?.stream.getAudioTracks().forEach((t) => (t.enabled = mic));
    if (video.current && media) video.current.srcObject = media.stream;
  }, [media, cam, mic]);

  async function join() {
    if (!media) return;
    setBusy(true);
    setError("");
    try {
      const res = await joinMeeting(info.code);
      const room = new MeetingRoom(res.data, me, media.stream, res.iceServers, media, { mic, cam });
      handedOff.current = true;
      onJoined(room);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't join. Please try again.");
      setBusy(false);
    }
  }

  const others = info.people.filter((p) => p.id !== me.id);
  const showCam = media?.hasCam && cam;

  return (
    <div className="container-x py-5 sm:py-10">
      <div className="mx-auto grid max-w-4xl gap-5 lg:grid-cols-[1.4fr_1fr] lg:items-center lg:gap-8">
        <div className="relative aspect-[4/5] max-h-[58vh] w-full overflow-hidden rounded-[22px] bg-ink sm:aspect-video sm:max-h-none">
          {showCam ? (
            <video ref={video} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center text-white/70">
              <ChatAvatar name={me.name} url={me.avatarUrl} className="h-20 w-20 text-2xl" />
              <p className="text-sm">
                {!supported ? "Your browser can't do video meetings" : !media ? "Starting your camera…" : !media.hasCam ? "No camera. You can still talk and listen." : "Your camera is off"}
              </p>
            </div>
          )}

          {/* Join with the mic and camera on or off */}
          {media ? (
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-3">
              <LobbyToggle on={mic && media.hasMic} disabled={!media.hasMic} onClick={() => setMic((v) => !v)} label={mic ? "Join muted" : "Join with mic on"} d={mic && media.hasMic ? paths.micOn : paths.micOff} />
              <LobbyToggle on={cam && media.hasCam} disabled={!media.hasCam} onClick={() => setCam((v) => !v)} label={cam ? "Join with camera off" : "Join with camera on"} d={cam && media.hasCam ? paths.camOn : paths.camOff} />
            </div>
          ) : null}
          {media && !media.hasMic ? (
            <p className="absolute inset-x-3 top-3 rounded-lg bg-black/60 px-3 py-2 text-center text-xs text-white">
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

          {media ? (
            <p className="mt-3 text-sm text-ink-3">
              You&apos;ll join with your mic <strong>{mic && media.hasMic ? "on" : "off"}</strong> and camera <strong>{cam && media.hasCam ? "on" : "off"}</strong>. You can change
              either inside.
            </p>
          ) : null}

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
          {isPhone() ? (
            <p className="mt-4 rounded-xl bg-sand px-4 py-3 text-xs leading-relaxed text-ink-3">
              {isIOS()
                ? "On iPhone, keep this page open during the meeting. If you leave it, your mic and camera pause until you come back."
                : "You can leave this page and still hear everyone. Your camera pauses while you're away."}{" "}
              To show something on your phone, use <strong>Show photos</strong> inside the meeting.
            </p>
          ) : null}
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Video goes straight between the people in the meeting. Rezlify doesn&apos;t record it. Be kind, and keep payments on Rezlify.
          </p>
        </div>
      </div>
    </div>
  );
}

function LobbyToggle({ on, disabled, onClick, label, d }: { on: boolean; disabled: boolean; onClick: () => void; label: string; d: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={on}
      className={cn(
        "flex h-12 w-12 items-center justify-center rounded-full backdrop-blur transition-colors disabled:opacity-40",
        on ? "bg-white/20 text-white hover:bg-white/30" : "bg-danger-600 text-white",
      )}
    >
      <Svg d={d} />
    </button>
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

/** Full screen for the shared screen: the whole stage where allowed, the video itself on iPhone. */
async function goFullscreen(box: HTMLElement | null) {
  if (!box) return;
  const video = box.querySelector("video") as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if (box.requestFullscreen) {
      await box.requestFullscreen();
      // Phones: turn sideways for a wide screen, where the browser allows it.
      await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.("landscape").catch(() => undefined);
      return;
    }
  } catch {
    /* fall through to the video's own full screen */
  }
  video?.webkitEnterFullscreen?.();
}

function Room({ room, info, onClose }: { room: MeetingRoom; info: MeetingInfo; onClose: () => void }) {
  const s = useRoom(room);
  const user = useSession();
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const warned = useRef(false);
  const [warning, setWarning] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const [sidewaysTip, setSidewaysTip] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const swipe = useRef<number | null>(null);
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

  // Leaving full screen when sharing stops.
  const sharerId = s.screen ? "me" : (s.peers.find((p) => p.screen)?.id ?? null);
  useEffect(() => {
    if (!sharerId && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, [sharerId]);

  // iPhones can't turn the screen for us: suggest it when someone starts sharing (while upright).
  useEffect(() => {
    if (!sharerId || sharerId === "me" || !isIOS() || window.matchMedia("(orientation: landscape)").matches) return;
    setSidewaysTip(true);
    const t = window.setTimeout(() => setSidewaysTip(false), 8000);
    return () => window.clearTimeout(t);
  }, [sharerId]);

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
              <a href={onMeetHost() ? `${MAIN_ORIGIN}/account/bookings` : "/account/bookings"} className="inline-flex h-11 items-center rounded-[10px] bg-white px-5 text-sm font-semibold text-ink">
                Back to the booking
              </a>
            ) : null}
            <Link href={meetHomePath()} onClick={onClose} className="inline-flex h-11 items-center rounded-[10px] border border-white/25 px-5 text-sm font-semibold">
              Your meetings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const me = <MeTile room={room} s={s} name={user?.name ?? "You"} avatarUrl={user?.avatarUrl ?? null} />;
  const count = 1 + s.peers.length;
  const sharerName = sharerId === "me" ? "You" : s.peers.find((p) => p.id === sharerId)?.name;
  const recorders = s.peers.filter((p) => p.recording);

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#0E1211] text-white">
      {/* Top bar */}
      <header className="flex items-center justify-between gap-2 px-3 pb-2 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-6 sm:py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{info.title ?? `${info.host.name}'s meeting`}</p>
          <p className="truncate text-xs text-white/60">
            {count} of {info.maxPeople} · {s.phase === "connecting" ? "Connecting…" : s.endsAt ? "Live" : "Waiting for others"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {left !== null ? (
            <span className={cn("rounded-full px-2.5 py-1.5 text-sm font-bold tabular-nums sm:px-3", left <= 5 * 60_000 ? "bg-amber-400 text-ink" : "bg-white/10")}>{clock(left)}</span>
          ) : (
            <span className="hidden rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80 md:inline">The clock starts when someone joins</span>
          )}
          <button
            type="button"
            onClick={() => void copy()}
            aria-label="Copy the meeting link"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-2.5 text-xs font-semibold hover:bg-white/20 sm:px-3.5"
          >
            <Svg d={paths.link} className="h-4 w-4" />
            <span className="hidden sm:inline">{copied ? "Link copied" : "Copy link"}</span>
            {copied ? <span className="sm:hidden">Copied</span> : null}
          </button>
        </div>
      </header>

      {/* Notices */}
      <div className="space-y-1.5 px-3 empty:hidden sm:px-6">
        {s.recording || recorders.length ? (
          <p className="flex items-center justify-center gap-2 rounded-xl bg-danger-600/90 px-3 py-2 text-center text-xs font-semibold">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-white" aria-hidden />
            {s.recording ? "You're recording this meeting. Everyone can see this." : `${recorders.map((p) => p.name).join(" and ")} ${recorders.length === 1 ? "is" : "are"} recording this meeting.`}
          </p>
        ) : null}
        {warning ? (
          <p role="status" className="rounded-xl bg-amber-400 px-3 py-2 text-center text-xs font-semibold text-ink sm:text-sm">
            5 minutes left. The meeting ends for everyone at 0:00.
          </p>
        ) : null}
        {s.camPaused ? <p className="rounded-xl bg-white/10 px-3 py-2 text-center text-xs text-white/80">Cameras are paused while {sharerName} shares their screen.</p> : null}
        {s.error ? <p className="rounded-xl bg-danger-600 px-3 py-2 text-center text-xs font-semibold sm:text-sm">{s.error}</p> : null}
      </div>

      {/* Videos */}
      <main className="relative min-h-0 flex-1 p-2 sm:px-6 sm:pb-3 sm:pt-2">
        {sharerId ? (
          // Someone is sharing: their screen is the stage, everyone else in a strip.
          <div className="flex h-full flex-col gap-2 lg:flex-row lg:gap-3">
            <div ref={stage} className="relative min-h-0 flex-1 bg-black lg:rounded-2xl">
              {sharerId === "me" ? (
                <VideoBox stream={room.screenStream} label={s.presenting ? "" : "Your screen"} muted contain />
              ) : (
                <PeerTile peer={s.peers.find((p) => p.id === sharerId)!} contain />
              )}
              {sidewaysTip ? (
                <p className="absolute inset-x-3 bottom-3 rounded-xl bg-black/70 px-3 py-2 text-center text-xs font-semibold backdrop-blur">
                  Turn your phone sideways for a bigger view, then tap Full screen.
                </p>
              ) : null}
              {sharerId !== "me" ? (
                <button
                  type="button"
                  onClick={() => {
                    setSidewaysTip(false);
                    void goFullscreen(stage.current);
                  }}
                  aria-label="Full screen"
                  className="absolute right-2 top-2 inline-flex h-10 items-center gap-1.5 rounded-full bg-black/60 px-3 text-xs font-semibold backdrop-blur hover:bg-black/75"
                >
                  <Svg d={paths.expand} className="h-4 w-4" />
                  Full screen
                </button>
              ) : null}

              {/* Showing photos: next/previous (or swipe), add more, stop */}
              {s.presenting ? (
                <>
                  <div
                    className="absolute inset-0"
                    onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
                    onTouchEnd={(e) => {
                      const start = swipe.current;
                      swipe.current = null;
                      if (start === null) return;
                      const dx = e.changedTouches[0].clientX - start;
                      if (Math.abs(dx) > 40) room.showSlide(s.presenting!.index + (dx < 0 ? 1 : -1));
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-2">
                    <button type="button" onClick={() => room.showSlide(s.presenting!.index - 1)} aria-label="Previous photo" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-lg backdrop-blur">
                      ‹
                    </button>
                    <span className="rounded-full bg-black/60 px-3 py-1.5 text-xs font-semibold tabular-nums backdrop-blur">
                      {s.presenting.index + 1} of {s.presenting.count}
                    </span>
                    <button type="button" onClick={() => room.showSlide(s.presenting!.index + 1)} aria-label="Next photo" className="flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-lg backdrop-blur">
                      ›
                    </button>
                    <button type="button" onClick={() => photoInput.current?.click()} className="h-10 rounded-full bg-black/60 px-3 text-xs font-semibold backdrop-blur">
                      + Add
                    </button>
                    <button type="button" onClick={() => void room.stopScreen()} className="h-10 rounded-full bg-white px-3.5 text-xs font-semibold text-ink">
                      Stop
                    </button>
                  </div>
                </>
              ) : null}
            </div>
            <div className="no-scrollbar flex h-20 shrink-0 gap-2 overflow-x-auto sm:h-24 lg:h-auto lg:w-56 lg:flex-col lg:gap-3">
              {sharerId !== "me" ? <div className="aspect-video h-full shrink-0 lg:h-auto lg:w-full">{me}</div> : null}
              {s.peers
                .filter((p) => p.id !== sharerId)
                .map((p) => (
                  <div key={p.id} className="aspect-video h-full shrink-0 lg:h-auto lg:w-full">
                    <PeerTile peer={p} small />
                  </div>
                ))}
            </div>
          </div>
        ) : count === 2 ? (
          // Two people: the other person fills the screen, you in a small corner window.
          <div className="relative h-full">
            <PeerTile peer={s.peers[0]} />
            <div className="absolute bottom-3 right-3 aspect-[3/4] w-24 overflow-hidden rounded-xl shadow-[0_8px_30px_rgb(0_0_0/0.5)] ring-1 ring-white/15 sm:aspect-video sm:w-56">
              {me}
            </div>
          </div>
        ) : (
          <div className={cn("grid h-full gap-2 sm:gap-3", count === 1 ? "grid-cols-1" : "grid-cols-1 grid-rows-3 sm:grid-cols-2 sm:grid-rows-2", count === 4 && "grid-cols-2 grid-rows-2")}>
            <div className="min-h-0">{me}</div>
            {s.peers.map((p) => (
              <div key={p.id} className="min-h-0">
                <PeerTile peer={p} />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Controls */}
      <footer className="flex items-center justify-center gap-2 px-3 pb-[calc(0.875rem+env(safe-area-inset-bottom))] pt-1.5 sm:gap-3">
        <RoundButton on={s.mic} disabled={!s.hasMic} label={s.mic ? "Mute" : "Unmute"} onClick={() => room.toggleMic()}>
          <path d={s.mic ? paths.micOn : paths.micOff} />
        </RoundButton>
        <RoundButton
          on={s.cam}
          disabled={!s.hasCam || s.screen || s.camPaused}
          label={s.screen ? "Camera is off while you share your screen" : s.camPaused ? "Cameras are paused while someone shares their screen" : s.cam ? "Turn camera off" : "Turn camera on"}
          onClick={() => room.toggleCam()}
        >
          <path d={s.cam ? paths.camOn : paths.camOff} />
        </RoundButton>
        {canShareScreen() ? (
          <RoundButton
            on={!s.screen}
            highlight={s.screen}
            disabled={!s.screen && s.peers.some((p) => p.screen)}
            label={s.screen ? "Stop sharing" : "Share your screen"}
            onClick={() => void room.shareScreen()}
          >
            <path d={paths.screen} />
          </RoundButton>
        ) : null}
        <RoundButton
          on={!s.presenting}
          highlight={!!s.presenting}
          disabled={(!s.presenting && s.screen) || (!s.screen && s.peers.some((p) => p.screen))}
          label={s.presenting ? "Stop showing photos" : "Show photos (screenshots or pictures from your phone)"}
          onClick={() => (s.presenting ? void room.stopScreen() : photoInput.current?.click())}
        >
          <path d={paths.photos} />
        </RoundButton>
        {canRecord() ? (
          <RoundButton on={!s.recording} danger={s.recording} label={s.recording ? "Stop recording (the file downloads)" : "Record this meeting"} onClick={() => (s.recording ? room.stopRecording() : void room.startRecording())}>
            {s.recording ? (
              <path d="M8 8h8v8H8z" />
            ) : (
              <>
                <circle cx="12" cy="12" r="8" />
                <circle cx="12" cy="12" r="3.5" fill="currentColor" />
              </>
            )}
          </RoundButton>
        ) : null}
        <button
          type="button"
          onClick={() => (info.isHost ? setLeaving(true) : leave())}
          aria-label="Leave"
          className="inline-flex h-12 items-center gap-2 rounded-full bg-danger-600 px-4 text-sm font-semibold hover:bg-danger-600/90 sm:px-5"
        >
          <Svg d={paths.leave} />
          <span className="hidden sm:inline">Leave</span>
        </button>
      </footer>

      <input
        ref={photoInput}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (files.length) void room.presentPhotos(files);
        }}
      />

      {/* Everyone's voice plays here, not through the videos, so it keeps going with the page in the
          background (Android) and while tiles move around. */}
      {s.peers.map((p) => (p.stream ? <PeerAudio key={p.id} stream={p.stream} /> : null))}

      {/* Host leaving: just you, or end it for everyone */}
      {leaving ? (
        <div className="absolute inset-0 z-10 flex items-end justify-center bg-black/60 sm:items-center" onClick={() => setLeaving(false)}>
          <div className="w-full max-w-sm rounded-t-[24px] bg-[#1A1F1D] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-[24px]" onClick={(e) => e.stopPropagation()}>
            <p className="text-base font-extrabold">Leave the meeting?</p>
            <p className="mt-1 text-sm text-white/60">You started it. You can leave and let the others carry on, or end it for everyone.</p>
            <div className="mt-4 grid gap-2">
              <button type="button" onClick={() => void endForAll()} className="h-12 rounded-[12px] bg-danger-600 text-sm font-semibold">
                End for everyone
              </button>
              <button type="button" onClick={leave} className="h-12 rounded-[12px] bg-white/10 text-sm font-semibold hover:bg-white/15">
                Just leave
              </button>
              <button type="button" onClick={() => setLeaving(false)} className="h-11 text-sm font-semibold text-white/60">
                Stay
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function RoundButton({
  on,
  disabled,
  highlight,
  danger,
  label,
  onClick,
  children,
}: {
  on: boolean;
  disabled?: boolean;
  highlight?: boolean;
  danger?: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-40",
        danger ? "bg-danger-600 text-white" : highlight ? "bg-brand-500 text-white" : on ? "bg-white/10 hover:bg-white/20" : "bg-white text-ink",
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
    <div className={cn("relative h-full w-full overflow-hidden", contain ? "bg-black" : "rounded-2xl bg-white/5")}>
      <video ref={ref} autoPlay playsInline muted={muted} className={cn("h-full w-full", contain ? "object-contain" : "object-cover", mirror && "-scale-x-100")} />
      {label ? <span className="absolute bottom-2 left-2 max-w-[80%] truncate rounded-md bg-black/55 px-2 py-0.5 text-xs font-semibold">{label}</span> : null}
    </div>
  );
}

function Placeholder({ name, avatarUrl, note, small = false }: { name: string; avatarUrl: string | null; note?: string; small?: boolean }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-2xl bg-white/5 px-2 text-center">
      <ChatAvatar name={name} url={avatarUrl} className={small ? "h-9 w-9 text-xs" : "h-16 w-16 text-xl"} />
      {note ? <p className="max-w-full truncate text-xs text-white/60">{note}</p> : null}
    </div>
  );
}

function MicOff() {
  return (
    <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55" title="Muted">
      <Svg d={paths.micOff} className="h-4 w-4" />
    </span>
  );
}

function MeTile({ room, s, name, avatarUrl }: { room: MeetingRoom; s: RoomState; name: string; avatarUrl: string | null }) {
  return (
    <div className="relative h-full w-full">
      {s.cam && s.hasCam ? <VideoBox stream={room.local} label="You" muted mirror /> : <Placeholder name={name} avatarUrl={avatarUrl} note="You" small />}
      {!s.mic ? <MicOff /> : null}
    </div>
  );
}

function PeerTile({ peer: p, contain = false, small = false }: { peer: Peer; contain?: boolean; small?: boolean }) {
  const connecting = p.connection === "new" || p.connection === "connecting";
  const reconnecting = p.connection === "disconnected" || p.connection === "failed";
  const showVideo = p.stream && (p.cam || p.screen);
  return (
    <div className="relative h-full w-full">
      {showVideo ? (
        <VideoBox stream={p.stream} label={p.screen ? `${p.name} is sharing` : (p.name ?? "")} contain={contain || p.screen} muted />
      ) : (
        <Placeholder name={p.name ?? ""} avatarUrl={p.avatarUrl} note={connecting ? "Connecting…" : (p.name ?? undefined)} small={small} />
      )}
      {!p.mic ? <MicOff /> : null}
      {p.away ? (
        <span className="absolute inset-x-2 top-2 truncate rounded-lg bg-black/65 px-2 py-1 text-center text-[11px] font-semibold text-white/90">
          {p.name?.split(" ")[0]} stepped away
        </span>
      ) : reconnecting ? (
        <span className="absolute inset-x-2 top-2 truncate rounded-lg bg-black/65 px-2 py-1 text-center text-[11px] font-semibold text-white/90">Reconnecting…</span>
      ) : null}
    </div>
  );
}

/** One person's voice. Separate from their video, so it keeps playing in the background. */
function PeerAudio({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const audio = new MediaStream(stream.getAudioTracks());
    el.srcObject = audio;
    void el.play().catch(() => undefined);
  }, [stream]);
  return <audio ref={ref} autoPlay playsInline className="hidden" />;
}
