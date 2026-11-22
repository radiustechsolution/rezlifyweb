"use client";

import { getEcho, liveEnabled, socketId } from "@/lib/echo";

/**
 * Video meetings: up to 4 people, up to 35 minutes, browser to browser (WebRTC).
 *
 * Everyone in a meeting joins the presence channel meeting.{code}, so each browser knows who's in.
 * Each pair of people gets its own video line (a "mesh"). To set a line up, the browsers whisper
 * on the channel, always addressed to one person (and, once known, one tab: "sid"):
 *   the newcomer sends an "offer" to each person already there; they reply with an "answer";
 *   both send network "candidates". Mic, camera, screen-share and recording changes are whispered too.
 * One account is in a meeting once: opening it in another tab or device moves you there, and the
 * old one closes (it hears a "hello" from the same account with a different sid).
 */

/* --------------------------------- types --------------------------------- */

export type MeetingPerson = { id: string; name: string | null; avatarUrl: string | null };

export type MeetingInfo = {
  code: string;
  title: string | null;
  /** Started now, a link for later, or scheduled for a day and time. */
  kind: "instant" | "later" | "scheduled";
  scheduledFor: string | null;
  host: MeetingPerson;
  isHost: boolean;
  booking: { id: string; reference: string } | null;
  live: boolean;
  status: "waiting" | "live" | "ended";
  endReason: string | null;
  maxPeople: number;
  minutes: number;
  startedAt: string | null;
  endsAt: string | null;
  closesAt: string | null;
  people: MeetingPerson[];
  youAreIn: boolean;
  full: boolean;
};

/** Each account can host minutesPerDay of meetings a day; one that ends early leaves time for another. */
export type MeetingToday = { on: boolean; minutesPerDay: number; minutesLeft: number; canStart: boolean; open: MeetingInfo | null; maxPeople: number };

export type Peer = MeetingPerson & {
  stream: MediaStream | null;
  mic: boolean;
  cam: boolean;
  screen: boolean;
  recording: boolean;
  /** They left the page (e.g. minimised the browser on their phone). */
  away: boolean;
  connection: RTCPeerConnectionState | "new";
};

type Addressed = { from: string; sid: string; to: string; toSid?: string };
type Signal =
  | (Addressed & { kind: "offer"; sdp: string })
  | (Addressed & { kind: "answer"; sdp: string })
  | (Addressed & { kind: "candidate"; candidate: RTCIceCandidateInit });

type MediaState = { from: string; mic: boolean; cam: boolean; screen: boolean; recording: boolean; away: boolean };

export class MeetingError extends Error {
  constructor(
    message: string,
    public status = 0,
  ) {
    super(message);
  }
}

/* ------------------------------ api helpers ------------------------------ */

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    const sid = socketId();
    res = await fetch(url, {
      ...init,
      headers: { Accept: "application/json", "Content-Type": "application/json", ...(sid ? { "X-Socket-ID": sid } : {}), ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new MeetingError("No internet connection. Please try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new MeetingError(body?.message ?? "Something went wrong. Please try again.", res.status);
  return body as T;
}

type Joined = { data: MeetingInfo; iceServers: RTCIceServer[]; message: string };

export type RecentMeeting = {
  code: string;
  title: string | null;
  isHost: boolean;
  host: MeetingPerson;
  live: boolean;
  status: "waiting" | "live" | "ended";
  endReason: string | null;
  createdAt: string;
  startedAt: string | null;
  minutes: number;
  people: MeetingPerson[];
};

export const fetchUpcoming = async () => (await call<{ data: MeetingInfo[] }>("/api/meetings/upcoming")).data;
/** A meeting made ahead: with scheduledFor ("2026-11-23T14:30", Lagos time) it's scheduled; without, a link for later. */
export const planMeeting = (body: { title?: string; scheduled_for?: string; booking_id?: string }) => call<{ data: MeetingInfo; message: string }>("/api/meetings/plan", { method: "POST", body: JSON.stringify(body) });
export const cancelMeeting = (code: string) => endMeeting(code);
export const fetchRecent = async () => (await call<{ data: RecentMeeting[] }>("/api/meetings/recent")).data;
export const fetchToday = async () => (await call<{ data: MeetingToday }>("/api/meetings/today")).data;
export const fetchMeeting = async (code: string) => (await call<{ data: MeetingInfo }>(`/api/meetings/${code}`)).data;
export const startMeeting = (body: { title?: string; booking_id?: string }) => call<Joined>("/api/meetings", { method: "POST", body: JSON.stringify(body) });
export const joinMeeting = (code: string) => call<Joined>(`/api/meetings/${code}/join`, { method: "POST", body: "{}" });
export const endMeeting = (code: string) => call<{ message: string }>(`/api/meetings/${code}/end`, { method: "POST", body: "{}" });

export function leaveMeeting(code: string) {
  // keepalive: still sent when the tab is closing.
  void fetch(`/api/meetings/${code}/leave`, { method: "POST", keepalive: true, headers: { Accept: "application/json", "Content-Type": "application/json" }, body: "{}" }).catch(() => undefined);
}

/** Links to a meeting: meet.rezlify.com/CODE on the live site (see lib/meet-host.ts). */
export { meetingUrl, meetingPath, meetHomePath, meetLoginHref } from "./meet-host";

export const meetingsAvailable = () =>
  liveEnabled && typeof window !== "undefined" && "RTCPeerConnection" in window && !!navigator.mediaDevices?.getUserMedia;

export const canShareScreen = () => typeof navigator !== "undefined" && !!navigator.mediaDevices && "getDisplayMedia" in navigator.mediaDevices;

/** Recording needs screen capture and MediaRecorder (computers). */
export const canRecord = () => canShareScreen() && typeof window !== "undefined" && "MediaRecorder" in window;

/* ------------------------------ local media ------------------------------ */

/**
 * Camera and microphone, kept small so four people fit on mobile data (360p, 15 fps).
 * Falls back to microphone only, then to nothing (you can still watch and listen).
 */
export async function getLocalMedia(): Promise<{ stream: MediaStream; hasCam: boolean; hasMic: boolean }> {
  const video = { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 15, max: 20 }, facingMode: "user" };
  const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video, audio });
    return { stream, hasCam: true, hasMic: true };
  } catch {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio });
      return { stream, hasCam: false, hasMic: true };
    } catch {
      return { stream: new MediaStream(), hasCam: false, hasMic: false };
    }
  }
}

/* ------------------------------ the room ------------------------------ */

type Listener = () => void;

type EchoPresence = {
  here: (cb: (members: MeetingPerson[]) => void) => EchoPresence;
  joining: (cb: (m: MeetingPerson) => void) => EchoPresence;
  leaving: (cb: (m: MeetingPerson) => void) => EchoPresence;
  listen: (event: string, cb: (e: never) => void) => EchoPresence;
  listenForWhisper: (event: string, cb: (e: never) => void) => EchoPresence;
  whisper: (event: string, data: unknown) => EchoPresence;
  error: (cb: (e: unknown) => void) => EchoPresence;
};

export type RoomState = {
  phase: "connecting" | "in" | "ended";
  peers: Peer[];
  mic: boolean;
  cam: boolean;
  screen: boolean;
  recording: boolean;
  /** Someone else is sharing their screen: everyone's camera is paused to keep the screen clear and fast. */
  camPaused: boolean;
  /** Showing photos instead of a screen (phones can't share their screen): which one, of how many. */
  presenting: { index: number; count: number } | null;
  hasCam: boolean;
  hasMic: boolean;
  endsAt: string | null;
  endedText: string | null;
  error: string | null;
};

/**
 * One meeting in this tab. Create it with the joined meeting and local media, then call open().
 * The page reads `state` (via subscribe) to draw the video tiles and buttons.
 */
export class MeetingRoom {
  state: RoomState;
  private listeners = new Set<Listener>();
  private pcs = new Map<string, RTCPeerConnection>();
  private pending = new Map<string, RTCIceCandidateInit[]>();
  private channel: EchoPresence | null = null;
  private channelName: string;
  private screenTrack: MediaStreamTrack | null = null;
  private screenMedia: MediaStream | null = null;
  private camBeforeScreen = false;
  /** Our camera was on when someone else started sharing (turn it back on when they stop). */
  private camBeforePause = false;
  private closed = false;
  /** This tab's own id, so one account in two tabs can be told apart. */
  private sid = Math.random().toString(36).slice(2, 12);
  /** The tab each person is connected from. */
  private peerSid = new Map<string, string>();
  private recorder: MediaRecorder | null = null;
  private wakeLock: { release: () => Promise<void> } | null = null;
  private slides: ImageBitmap[] = [];
  private slideCanvas: HTMLCanvasElement | null = null;
  private slideTimer: number | undefined;
  private reconnectTimers = new Map<string, number>();
  private onVisibility = () => this.visibilityChanged();
  private recordingCleanup: (() => void) | null = null;

  constructor(
    private meeting: MeetingInfo,
    private me: MeetingPerson,
    public local: MediaStream,
    private iceServers: RTCIceServer[],
    media: { hasCam: boolean; hasMic: boolean },
    /** What they chose in the lobby: join with the mic and camera on or off. */
    start: { mic: boolean; cam: boolean } = { mic: true, cam: true },
  ) {
    this.channelName = `meeting.${meeting.code}`;
    const micOn = media.hasMic && start.mic;
    const camOn = media.hasCam && start.cam;
    local.getAudioTracks().forEach((t) => (t.enabled = micOn));
    local.getVideoTracks().forEach((t) => (t.enabled = camOn));
    this.state = {
      phase: "connecting",
      peers: [],
      mic: micOn,
      cam: camOn,
      screen: false,
      recording: false,
      camPaused: false,
      presenting: null,
      hasCam: media.hasCam,
      hasMic: media.hasMic,
      endsAt: meeting.endsAt,
      endedText: null,
      error: null,
    };
  }

  subscribe(l: Listener) {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  private set(patch: Partial<RoomState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  private setPeer(id: string, patch: Partial<Peer>) {
    const exists = this.state.peers.some((p) => p.id === id);
    const peers = exists
      ? this.state.peers.map((p) => (p.id === id ? { ...p, ...patch } : p))
      : [...this.state.peers, { id, name: null, avatarUrl: null, stream: null, mic: true, cam: true, screen: false, recording: false, away: false, connection: "new" as const, ...patch }];
    this.set({ peers });
  }

  open() {
    if (this.channel || this.closed) return;
    const echo = getEcho();
    if (!echo) {
      this.set({ error: "Meetings need the live connection. Please refresh and try again." });
      return;
    }

    const ch = echo.join(this.channelName) as unknown as EchoPresence;
    this.channel = ch;

    // Already in the room when we arrive: we call each of them. This also runs again after the
    // live connection drops and comes back, so every line is rebuilt fresh.
    ch.here((members) => {
      this.set({ phase: "in", error: null });
      this.whisper("hello", { from: this.me.id, sid: this.sid });
      const ids = new Set(members.map((m) => m.id));
      for (const p of this.state.peers) if (!ids.has(p.id)) this.dropPeer(p.id, true);
      for (const m of members) {
        if (m.id === this.me.id) continue;
        this.dropPeer(m.id);
        this.setPeer(m.id, { name: m.name, avatarUrl: m.avatarUrl });
        void this.offerTo(m.id);
      }
      this.broadcastMedia();
    });
    // Someone new: they'll call us. Show them straight away.
    ch.joining((m) => {
      if (m.id === this.me.id) return;
      this.setPeer(m.id, { name: m.name, avatarUrl: m.avatarUrl });
      this.broadcastMedia();
    });
    ch.leaving((m) => this.dropPeer(m.id, true));
    ch.listenForWhisper("signal", (s: Signal) => {
      if (s.to === this.me.id && (!s.toSid || s.toSid === this.sid)) void this.onSignal(s);
    });
    ch.listenForWhisper("media", (m: MediaState) => {
      if (m.from !== this.me.id && this.state.peers.some((p) => p.id === m.from)) {
        this.setPeer(m.from, { mic: m.mic, cam: m.cam, screen: m.screen, recording: m.recording, away: !!m.away });
        this.followScreenShare();
      }
    });
    // The same account opened the meeting somewhere else: that one wins, this one closes.
    ch.listenForWhisper("hello", (h: { from: string; sid: string }) => {
      if (h.from === this.me.id && h.sid !== this.sid) this.finish("You opened this meeting in another tab or device, so we closed it here.");
    });
    ch.listen(".meeting.started", (e: { endsAt: string | null }) => this.set({ endsAt: e.endsAt }));
    ch.listen(".meeting.ended", (e: { reason: string | null }) =>
      this.finish(e.reason === "time" ? "Time's up. The meeting has ended." : e.reason === "host" ? "The host ended the meeting." : "The meeting has ended."),
    );
    ch.error(() => this.set({ error: "We couldn't connect you to the meeting. It may have ended. Please refresh." }));

    document.addEventListener("visibilitychange", this.onVisibility);
    void this.keepAwake();
    // Android shows "meeting in progress" with the page in the background, and keeps the sound going.
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: this.meeting.title ?? "Video meeting", artist: "Rezlify meeting" });
        navigator.mediaSession.playbackState = "playing";
      } catch {
        /* not supported */
      }
    }
  }

  /** Stop the screen dimming or locking during the meeting (it's taken back when you leave the page). */
  private async keepAwake() {
    try {
      const lock = await (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen");
      this.wakeLock = lock ?? null;
    } catch {
      /* not supported, or the page is hidden */
    }
  }

  /** Leaving the page (minimising) shows you as away; coming back reconnects anything that dropped. */
  private visibilityChanged() {
    if (this.closed) return;
    const away = document.visibilityState === "hidden";
    this.broadcastMedia(away);
    if (away) return;
    void this.keepAwake();
    // Peers whose line dropped, or who we have no line to at all.
    const stale = this.state.peers
      .map((p) => p.id)
      .filter((id) => {
        const st = this.pcs.get(id)?.connectionState;
        return st !== "connected" && st !== "connecting" && st !== "new";
      });
    for (const id of stale) this.reconnect(id);
  }

  /** Rebuild the line to one person: we offer again, and they drop their old line when it arrives. */
  private reconnect(id: string) {
    window.clearTimeout(this.reconnectTimers.get(id));
    this.reconnectTimers.delete(id);
    if (this.closed || !this.state.peers.some((p) => p.id === id)) return;
    this.dropPeer(id);
    void this.offerTo(id);
  }

  private whisper(event: string, data: unknown) {
    try {
      this.channel?.whisper(event, data);
    } catch {
      /* dropped: things recover when the connection comes back */
    }
  }

  private broadcastMedia(away = typeof document !== "undefined" && document.visibilityState === "hidden") {
    this.whisper("media", { from: this.me.id, mic: this.state.mic, cam: this.state.cam, screen: this.state.screen, recording: this.state.recording, away } satisfies MediaState);
  }

  private peerConnection(id: string): RTCPeerConnection {
    const existing = this.pcs.get(id);
    if (existing) return existing;

    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    this.pcs.set(id, pc);

    pc.onicecandidate = (e) => {
      if (e.candidate) this.whisper("signal", { kind: "candidate", from: this.me.id, sid: this.sid, to: id, toSid: this.peerSid.get(id), candidate: e.candidate.toJSON() } satisfies Signal);
    };
    // Sound and picture arrive as separate tracks: keep both in one stream per person.
    pc.ontrack = (e) => {
      const current = this.state.peers.find((p) => p.id === id)?.stream;
      const others = current ? current.getTracks().filter((t) => t.kind !== e.track.kind) : [];
      this.setPeer(id, { stream: new MediaStream([...others, e.track]) });
      e.track.onunmute = () => {
        const now = this.state.peers.find((p) => p.id === id)?.stream;
        if (now) this.setPeer(id, { stream: new MediaStream(now.getTracks()) });
      };
    };
    pc.onconnectionstatechange = () => {
      if (this.pcs.get(id) !== pc) return; // an old line we already replaced
      this.setPeer(id, { connection: pc.connectionState });
      const st = pc.connectionState;
      if (st === "connected") {
        window.clearTimeout(this.reconnectTimers.get(id));
        this.reconnectTimers.delete(id);
      } else if (st === "disconnected" || st === "failed") {
        // Short drops (changing networks) often recover. If not, one side rebuilds the line:
        // whoever has the larger id, so both don't do it at once.
        window.clearTimeout(this.reconnectTimers.get(id));
        if (this.me.id > id) this.reconnectTimers.set(id, window.setTimeout(() => this.reconnect(id), st === "failed" ? 500 : 6000));
      }
    };

    return pc;
  }

  /** Our camera, mic (or empty slots for them, so screen sharing can be added later). */
  private addLocalTracks(pc: RTCPeerConnection) {
    const audio = this.local.getAudioTracks()[0];
    const video = this.screenTrack ?? this.local.getVideoTracks()[0];
    const kinds: ("audio" | "video")[] = ["audio", "video"];
    for (const kind of kinds) {
      const track = kind === "audio" ? audio : video;
      // Reuse a slot the other side's offer already made, if there is one.
      const free = pc.getTransceivers().find((t) => t.receiver.track.kind === kind && !t.sender.track && t.currentDirection !== "stopped");
      if (free) {
        free.direction = "sendrecv";
        if (track) void free.sender.replaceTrack(track);
        // Keep sound and picture together on the other side.
        (free.sender as RTCRtpSender & { setStreams?: (...s: MediaStream[]) => void }).setStreams?.(this.local);
      } else if (track) {
        pc.addTrack(track, this.local);
      } else {
        pc.addTransceiver(kind, { direction: "sendrecv" });
      }
    }
  }

  private async offerTo(id: string) {
    const pc = this.peerConnection(id);
    this.addLocalTracks(pc);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    this.whisper("signal", { kind: "offer", from: this.me.id, sid: this.sid, to: id, sdp: offer.sdp ?? "" } satisfies Signal);
  }

  private async onSignal(s: Signal) {
    try {
      if (s.kind === "offer") {
        // We never renegotiate, so an offer always means a fresh line (e.g. they rejoined).
        if (this.pcs.has(s.from)) this.dropPeer(s.from);
        this.peerSid.set(s.from, s.sid);
        const pc = this.peerConnection(s.from);
        await pc.setRemoteDescription({ type: "offer", sdp: s.sdp });
        this.addLocalTracks(pc);
        await this.flush(s.from);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.whisper("signal", { kind: "answer", from: this.me.id, sid: this.sid, to: s.from, toSid: s.sid, sdp: answer.sdp ?? "" } satisfies Signal);
        this.broadcastMedia();
      } else if (s.kind === "answer") {
        const pc = this.pcs.get(s.from);
        if (pc && pc.signalingState === "have-local-offer") {
          this.peerSid.set(s.from, s.sid);
          await pc.setRemoteDescription({ type: "answer", sdp: s.sdp });
          await this.flush(s.from);
        }
      } else if (s.kind === "candidate") {
        // From a tab we're not connected to (e.g. their old one): ignore.
        const known = this.peerSid.get(s.from);
        if (known && known !== s.sid) return;
        const pc = this.pcs.get(s.from);
        if (pc?.remoteDescription) await pc.addIceCandidate(s.candidate).catch(() => undefined);
        else this.pending.set(s.from, [...(this.pending.get(s.from) ?? []), s.candidate]);
      }
    } catch {
      /* one bad line shouldn't end the meeting for everyone */
    }
  }

  private async flush(id: string) {
    const list = this.pending.get(id) ?? [];
    this.pending.delete(id);
    for (const c of list) await this.pcs.get(id)?.addIceCandidate(c).catch(() => undefined);
  }

  /** While anyone else shares their screen, our camera pauses; it comes back when they stop. */
  private followScreenShare() {
    const othersSharing = this.state.peers.some((p) => p.screen);
    if (othersSharing && !this.state.camPaused) {
      this.camBeforePause = this.state.cam;
      this.local.getVideoTracks().forEach((t) => (t.enabled = false));
      this.set({ camPaused: true, cam: false });
      this.broadcastMedia();
    } else if (!othersSharing && this.state.camPaused) {
      const on = this.camBeforePause && this.state.hasCam && !this.state.screen;
      this.local.getVideoTracks().forEach((t) => (t.enabled = on));
      this.set({ camPaused: false, cam: on });
      this.broadcastMedia();
    }
  }

  private dropPeer(id: string, remove = false) {
    this.pcs.get(id)?.close();
    this.pcs.delete(id);
    this.pending.delete(id);
    if (remove) this.peerSid.delete(id);
    if (remove) {
      this.set({ peers: this.state.peers.filter((p) => p.id !== id) });
      // The person sharing left: cameras come back.
      this.followScreenShare();
    }
    else if (this.state.peers.some((p) => p.id === id)) this.setPeer(id, { stream: null, connection: "new" });
  }

  /* ------------------------------ controls ------------------------------ */

  toggleMic() {
    const on = !this.state.mic;
    this.local.getAudioTracks().forEach((t) => (t.enabled = on));
    this.set({ mic: on });
    this.broadcastMedia();
  }

  toggleCam() {
    if (!this.state.hasCam || this.state.screen || this.state.camPaused) return;
    const on = !this.state.cam;
    this.local.getVideoTracks().forEach((t) => (t.enabled = on));
    this.set({ cam: on });
    this.broadcastMedia();
  }

  private async replaceVideo(track: MediaStreamTrack | null) {
    for (const pc of this.pcs.values()) {
      const t = pc.getTransceivers().find((x) => x.receiver.track.kind === "video");
      await t?.sender.replaceTrack(track).catch(() => undefined);
    }
  }

  async shareScreen() {
    if (this.state.screen) return this.stopScreen();
    // One screen at a time.
    if (this.state.peers.some((p) => p.screen)) return;
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 10, max: 15 } }, audio: false });
      const track = display.getVideoTracks()[0];
      if (!track) return;
      track.contentHint = "detail";
      track.onended = () => void this.stopScreen();
      this.screenTrack = track;
      this.screenMedia = new MediaStream([track]);
      // The screen takes the camera's place; the camera goes off until sharing stops.
      this.camBeforeScreen = this.state.cam;
      this.local.getVideoTracks().forEach((t) => (t.enabled = false));
      await this.replaceVideo(track);
      this.set({ screen: true, cam: false });
      this.broadcastMedia();
    } catch {
      /* they cancelled the picker */
    }
  }

  async stopScreen() {
    window.clearInterval(this.slideTimer);
    this.slides.forEach((b) => b.close());
    this.slides = [];
    this.slideCanvas = null;
    if (this.state.presenting) this.set({ presenting: null });
    this.screenTrack?.stop();
    this.screenTrack = null;
    this.screenMedia = null;
    const camOn = this.camBeforeScreen && this.state.hasCam;
    this.local.getVideoTracks().forEach((t) => (t.enabled = camOn));
    await this.replaceVideo(this.local.getVideoTracks()[0] ?? null);
    this.set({ screen: false, cam: camOn });
    this.broadcastMedia();
  }

  /**
   * Record the meeting on this computer: the browser asks which tab or screen to record (choose
   * this tab, with its sound). Everyone's voices are mixed in, including yours. Everyone sees a
   * "Recording" mark while it runs. The file downloads when recording stops.
   */
  async startRecording(): Promise<void> {
    if (this.recorder || !canRecord()) return;
    let display: MediaStream;
    try {
      display = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 15, max: 24 } },
        audio: true,
        // Chrome: offer this tab first, and keep the meeting's own sound.
        ...({ preferCurrentTab: true, selfBrowserSurface: "include", systemAudio: "include" } as object),
      } as DisplayMediaStreamOptions);
    } catch {
      return; // they cancelled
    }

    // Mix the captured sound (the others) with your own microphone, which the tab doesn't play.
    const ctx = new AudioContext();
    const mix = ctx.createMediaStreamDestination();
    for (const s of [display, this.local]) {
      if (s.getAudioTracks().length) ctx.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(mix);
    }
    // Voices of people whose sound the capture missed (e.g. a whole screen picked without sound).
    if (!display.getAudioTracks().length) {
      for (const p of this.state.peers) if (p.stream?.getAudioTracks().length) ctx.createMediaStreamSource(new MediaStream(p.stream.getAudioTracks())).connect(mix);
    }

    const tracks = [...display.getVideoTracks(), ...mix.stream.getAudioTracks()];
    const type = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t)) ?? "";
    const recorder = new MediaRecorder(new MediaStream(tracks), type ? { mimeType: type, videoBitsPerSecond: 1_500_000 } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
      const ext = (recorder.mimeType || "").includes("mp4") ? "mp4" : "webm";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `rezlify-meeting-${this.meeting.code}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    };
    this.recordingCleanup = () => {
      display.getTracks().forEach((t) => t.stop());
      void ctx.close().catch(() => undefined);
    };
    // Stopping from the browser's own "Stop sharing" bar stops the recording too.
    display.getVideoTracks()[0]?.addEventListener("ended", () => this.stopRecording());

    recorder.start(1000);
    this.recorder = recorder;
    this.set({ recording: true });
    this.broadcastMedia();
  }

  stopRecording() {
    if (!this.recorder) return;
    if (this.recorder.state !== "inactive") this.recorder.stop();
    this.recorder = null;
    this.recordingCleanup?.();
    this.recordingCleanup = null;
    this.set({ recording: false });
    this.broadcastMedia();
  }

  /**
   * Show photos (screenshots, pictures) to everyone, like a shared screen. Phones can't share their
   * screen from a browser, so this is how to show something on your phone. One at a time.
   */
  async presentPhotos(files: File[]): Promise<void> {
    const images = files.filter((f) => f.type.startsWith("image/")).slice(0, 20);
    if (!images.length) return;
    if (!this.state.presenting && (this.state.screen || this.state.peers.some((p) => p.screen))) return;

    const bitmaps = (await Promise.all(images.map((f) => createImageBitmap(f).catch(() => null)))).filter((b): b is ImageBitmap => b !== null);
    if (!bitmaps.length) return;

    // Adding to what's already showing.
    if (this.state.presenting) {
      this.slides.push(...bitmaps);
      this.set({ presenting: { index: this.state.presenting.index, count: this.slides.length } });
      return;
    }

    this.slides = bitmaps;
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    this.slideCanvas = canvas;
    this.drawSlide(0);
    const track = canvas.captureStream(5).getVideoTracks()[0];
    if (!track) return;
    track.contentHint = "detail";
    // Redraw now and then, so people who join later get a picture too.
    this.slideTimer = window.setInterval(() => this.drawSlide(this.state.presenting?.index ?? 0), 1000);

    this.screenTrack = track;
    this.screenMedia = new MediaStream([track]);
    this.camBeforeScreen = this.state.cam;
    this.local.getVideoTracks().forEach((t) => (t.enabled = false));
    await this.replaceVideo(track);
    this.set({ screen: true, cam: false, presenting: { index: 0, count: this.slides.length } });
    this.broadcastMedia();
  }

  /** Go to another photo (wraps round). */
  showSlide(index: number) {
    if (!this.state.presenting || !this.slides.length) return;
    const i = ((index % this.slides.length) + this.slides.length) % this.slides.length;
    this.drawSlide(i);
    this.set({ presenting: { index: i, count: this.slides.length } });
  }

  private drawSlide(i: number) {
    const canvas = this.slideCanvas;
    const img = this.slides[i];
    const ctx = canvas?.getContext("2d");
    if (!canvas || !img || !ctx) return;
    // Portrait phone screenshots get a tall canvas, so they aren't tiny.
    const portrait = img.height > img.width;
    const w = portrait ? 720 : 1280;
    const h = portrait ? 1280 : 720;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, w, h);
    const scale = Math.min(w / img.width, h / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }

  get screenStream(): MediaStream | null {
    return this.screenMedia;
  }

  /** Leave (or show why it ended), and let go of the camera. */
  finish(text: string | null = null) {
    if (this.closed) return;
    this.closed = true;
    this.stopRecording();
    document.removeEventListener("visibilitychange", this.onVisibility);
    void this.wakeLock?.release().catch(() => undefined);
    this.wakeLock = null;
    for (const t of this.reconnectTimers.values()) window.clearTimeout(t);
    window.clearInterval(this.slideTimer);
    this.slides.forEach((b) => b.close());
    this.slides = [];
    if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "none";
    for (const id of [...this.pcs.keys()]) this.dropPeer(id);
    this.screenTrack?.stop();
    this.local.getTracks().forEach((t) => t.stop());
    try {
      getEcho()?.leave(this.channelName);
    } catch {
      /* already gone */
    }
    this.channel = null;
    this.set({ phase: "ended", endedText: text, peers: [] });
  }
}
