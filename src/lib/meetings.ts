"use client";

import { getEcho, liveEnabled, socketId } from "@/lib/echo";

/**
 * Video meetings: up to 4 people, up to 35 minutes, browser to browser (WebRTC).
 *
 * Everyone in a meeting joins the presence channel meeting.{code}, so each browser knows who's in.
 * Each pair of people gets its own video line (a "mesh"). To set a line up, the browsers whisper
 * on the channel, always addressed to one person:
 *   the newcomer sends an "offer" to each person already there; they reply with an "answer";
 *   both send network "candidates". Mic, camera and screen-share changes are whispered too.
 */

/* --------------------------------- types --------------------------------- */

export type MeetingPerson = { id: string; name: string | null; avatarUrl: string | null };

export type MeetingInfo = {
  code: string;
  title: string | null;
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

export type MeetingToday = { perDay: number; used: number; canStart: boolean; open: MeetingInfo | null; minutes: number; maxPeople: number };

export type Peer = MeetingPerson & {
  stream: MediaStream | null;
  mic: boolean;
  cam: boolean;
  screen: boolean;
  connection: RTCPeerConnectionState | "new";
};

type Signal =
  | { kind: "offer"; from: string; to: string; sdp: string }
  | { kind: "answer"; from: string; to: string; sdp: string }
  | { kind: "candidate"; from: string; to: string; candidate: RTCIceCandidateInit };

type MediaState = { from: string; mic: boolean; cam: boolean; screen: boolean };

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

export const fetchToday = async () => (await call<{ data: MeetingToday }>("/api/meetings/today")).data;
export const fetchMeeting = async (code: string) => (await call<{ data: MeetingInfo }>(`/api/meetings/${code}`)).data;
export const startMeeting = (body: { title?: string; booking_id?: string }) => call<Joined>("/api/meetings", { method: "POST", body: JSON.stringify(body) });
export const joinMeeting = (code: string) => call<Joined>(`/api/meetings/${code}/join`, { method: "POST", body: "{}" });
export const endMeeting = (code: string) => call<{ message: string }>(`/api/meetings/${code}/end`, { method: "POST", body: "{}" });

export function leaveMeeting(code: string) {
  // keepalive: still sent when the tab is closing.
  void fetch(`/api/meetings/${code}/leave`, { method: "POST", keepalive: true, headers: { Accept: "application/json", "Content-Type": "application/json" }, body: "{}" }).catch(() => undefined);
}

export const meetingUrl = (code: string) => `${typeof window !== "undefined" ? window.location.origin : "https://rezlify.com"}/meet/${code}`;

export const meetingsAvailable = () =>
  liveEnabled && typeof window !== "undefined" && "RTCPeerConnection" in window && !!navigator.mediaDevices?.getUserMedia;

export const canShareScreen = () => typeof navigator !== "undefined" && !!navigator.mediaDevices && "getDisplayMedia" in navigator.mediaDevices;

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
  private closed = false;

  constructor(
    private meeting: MeetingInfo,
    private me: MeetingPerson,
    public local: MediaStream,
    private iceServers: RTCIceServer[],
    media: { hasCam: boolean; hasMic: boolean },
  ) {
    this.channelName = `meeting.${meeting.code}`;
    this.state = {
      phase: "connecting",
      peers: [],
      mic: media.hasMic,
      cam: media.hasCam,
      screen: false,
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
      : [...this.state.peers, { id, name: null, avatarUrl: null, stream: null, mic: true, cam: true, screen: false, connection: "new" as const, ...patch }];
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

    // Already in the room when we arrive: we call each of them.
    ch.here((members) => {
      this.set({ phase: "in" });
      for (const m of members) {
        if (m.id === this.me.id) continue;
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
      if (s.to === this.me.id) void this.onSignal(s);
    });
    ch.listenForWhisper("media", (m: MediaState) => {
      if (m.from !== this.me.id && this.state.peers.some((p) => p.id === m.from)) this.setPeer(m.from, { mic: m.mic, cam: m.cam, screen: m.screen });
    });
    ch.listen(".meeting.started", (e: { endsAt: string | null }) => this.set({ endsAt: e.endsAt }));
    ch.listen(".meeting.ended", (e: { reason: string | null }) =>
      this.finish(e.reason === "time" ? "Time's up. The meeting has ended." : e.reason === "host" ? "The host ended the meeting." : "The meeting has ended."),
    );
    ch.error(() => this.set({ error: "We couldn't connect you to the meeting. It may have ended. Please refresh." }));
  }

  private whisper(event: string, data: unknown) {
    try {
      this.channel?.whisper(event, data);
    } catch {
      /* dropped: things recover when the connection comes back */
    }
  }

  private broadcastMedia() {
    this.whisper("media", { from: this.me.id, mic: this.state.mic, cam: this.state.cam, screen: this.state.screen } satisfies MediaState);
  }

  private peerConnection(id: string): RTCPeerConnection {
    const existing = this.pcs.get(id);
    if (existing) return existing;

    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    this.pcs.set(id, pc);

    pc.onicecandidate = (e) => {
      if (e.candidate) this.whisper("signal", { kind: "candidate", from: this.me.id, to: id, candidate: e.candidate.toJSON() } satisfies Signal);
    };
    pc.ontrack = (e) => {
      const stream = e.streams[0] ?? new MediaStream([e.track]);
      this.setPeer(id, { stream });
    };
    pc.onconnectionstatechange = () => {
      this.setPeer(id, { connection: pc.connectionState });
      if (pc.connectionState === "failed") pc.restartIce?.();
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
    this.whisper("signal", { kind: "offer", from: this.me.id, to: id, sdp: offer.sdp ?? "" } satisfies Signal);
  }

  private async onSignal(s: Signal) {
    try {
      if (s.kind === "offer") {
        // We never renegotiate, so an offer always means a fresh line (e.g. they rejoined).
        if (this.pcs.has(s.from)) this.dropPeer(s.from);
        const pc = this.peerConnection(s.from);
        await pc.setRemoteDescription({ type: "offer", sdp: s.sdp });
        this.addLocalTracks(pc);
        await this.flush(s.from);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.whisper("signal", { kind: "answer", from: this.me.id, to: s.from, sdp: answer.sdp ?? "" } satisfies Signal);
        this.broadcastMedia();
      } else if (s.kind === "answer") {
        const pc = this.pcs.get(s.from);
        if (pc && pc.signalingState === "have-local-offer") {
          await pc.setRemoteDescription({ type: "answer", sdp: s.sdp });
          await this.flush(s.from);
        }
      } else if (s.kind === "candidate") {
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

  private dropPeer(id: string, remove = false) {
    this.pcs.get(id)?.close();
    this.pcs.delete(id);
    this.pending.delete(id);
    if (remove) this.set({ peers: this.state.peers.filter((p) => p.id !== id) });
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
    if (!this.state.hasCam) return;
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
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 10, max: 15 } }, audio: false });
      const track = display.getVideoTracks()[0];
      if (!track) return;
      track.contentHint = "detail";
      track.onended = () => void this.stopScreen();
      this.screenTrack = track;
      this.screenMedia = new MediaStream([track]);
      await this.replaceVideo(track);
      this.set({ screen: true });
      this.broadcastMedia();
    } catch {
      /* they cancelled the picker */
    }
  }

  async stopScreen() {
    this.screenTrack?.stop();
    this.screenTrack = null;
    this.screenMedia = null;
    await this.replaceVideo(this.local.getVideoTracks()[0] ?? null);
    this.set({ screen: false });
    this.broadcastMedia();
  }

  get screenStream(): MediaStream | null {
    return this.screenMedia;
  }

  /** Leave (or show why it ended), and let go of the camera. */
  finish(text: string | null = null) {
    if (this.closed) return;
    this.closed = true;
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
