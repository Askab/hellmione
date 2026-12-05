import { PeerConnection } from './PeerConnection';

const HEARTBEAT_MS = 15000;

const EMPTY = { status: 'idle', groupId: null, participants: [], muted: false, deafened: false, error: null };

// One group call from this browser: joins/leaves through the API, keeps a PeerConnection
// to every other participant (mesh), sends heartbeats and relays signals in order.
// Emits 'change' whenever snapshot() changes. Framework-free; React reads it via CallProvider.
export class CallSession extends EventTarget {
  #groupId;
  #selfId;
  #callsApi;
  #signaling;
  #media;
  #createPeer;
  #timers;
  #iceServers = [];
  #peers = new Map(); // userId → { connection, stream, state, queue }
  #participants = [];
  #status = 'idle';
  #muted = false;
  #deafened = false;
  #mutedBeforeDeafen = false;
  #error = null;
  #heartbeat = null;
  #unsubscribe = null;

  constructor({
    groupId,
    selfId,
    callsApi,
    signaling,
    media,
    muted = false,
    deafened = false,
    createPeer = (options) => new PeerConnection(options),
    timers = { setInterval: globalThis.setInterval.bind(globalThis), clearInterval: globalThis.clearInterval.bind(globalThis) },
  }) {
    super();
    this.#groupId = groupId;
    this.#selfId = selfId;
    this.#callsApi = callsApi;
    this.#signaling = signaling;
    this.#media = media;
    this.#createPeer = createPeer;
    this.#timers = timers;
    this.#muted = muted || deafened;
    this.#deafened = deafened;
    this.#mutedBeforeDeafen = muted;
  }

  get groupId() {
    return this.#groupId;
  }

  snapshot() {
    if (this.#status === 'idle' && !this.#error) return { ...EMPTY, muted: this.#muted, deafened: this.#deafened };
    return {
      status: this.#status,
      groupId: this.#groupId,
      muted: this.#muted,
      deafened: this.#deafened,
      error: this.#error,
      participants: this.#participants.map((participant) => {
        const peer = this.#peers.get(participant.user_id);
        return {
          ...participant,
          self: participant.user_id === this.#selfId,
          stream: peer?.stream ?? null,
          connectionState: participant.user_id === this.#selfId ? 'connected' : (peer?.state ?? 'new'),
        };
      }),
    };
  }

  #emit() {
    this.dispatchEvent(new Event('change'));
  }

  #flags() {
    return { muted: this.#muted, deafened: this.#deafened, camera: false, screen: false };
  }

  async join() {
    this.#status = 'joining';
    this.#error = null;
    this.#emit();

    try {
      await this.#media.startMicrophone();
      this.#media.setMuted(this.#muted);
      const { call, ice_servers: iceServers } = await this.#callsApi.join(this.#groupId, this.#flags());
      this.#iceServers = iceServers ?? [];

      this.#unsubscribe = this.#signaling.subscribe((signal) => this.#handleSignal(signal));
      this.#status = 'connected';
      this.#applyCall(call);
      this.#heartbeat = this.#timers.setInterval(() => this.sendHeartbeat(), HEARTBEAT_MS);
    } catch (error) {
      this.#cleanup();
      this.#status = 'idle';
      this.#error = error;
      this.#emit();
      throw error;
    }
  }

  // Applies the server's call state: connect to new participants, drop the ones who left
  #applyCall(call) {
    if (this.#status !== 'connected') return;

    this.#participants = call?.participants ?? [];
    const present = new Set(this.#participants.map((participant) => participant.user_id));

    this.#participants.forEach(({ user_id: userId }) => {
      if (userId !== this.#selfId && !this.#peers.has(userId)) this.#connect(userId);
    });
    [...this.#peers.keys()].forEach((userId) => {
      if (!present.has(userId)) this.#disconnect(userId);
    });

    this.#emit();
  }

  #connect(userId) {
    const connection = this.#createPeer({
      peerId: userId,
      // A fixed rule both sides agree on
      polite: this.#selfId > userId,
      iceServers: this.#iceServers,
      send: (signal) => this.#signaling.send(userId, signal).catch(() => {}),
    });
    const peer = { connection, stream: null, state: 'new', queue: Promise.resolve() };
    this.#peers.set(userId, peer);

    connection.addEventListener('track', ({ track, streams }) => {
      peer.stream = streams?.[0] ?? new MediaStream([track]);
      this.#emit();
    });
    connection.addEventListener('error', ({ error }) => console.warn(`[call] connection to user ${userId}`, error));
    connection.addEventListener('statechange', ({ state }) => {
      peer.state = state;
      this.#emit();
    });

    const track = this.#media.audioTrack;
    if (track) connection.addTrack('audio', track, this.#media.stream);
    return peer;
  }

  #disconnect(userId) {
    this.#peers.get(userId)?.connection.close();
    this.#peers.delete(userId);
  }

  // Signals of a peer are handled one after the other (an SDP must be fetched first)
  #handleSignal({ from, resolve }) {
    if (this.#status !== 'connected' || from === this.#selfId) return;

    // A newcomer may signal before our call state knows about them
    const peer = this.#peers.get(from) ?? this.#connect(from);
    peer.queue = peer.queue
      .then(() => resolve())
      .then((signal) => peer.connection.handleSignal(signal))
      .catch((error) => console.warn(`[call] signal from user ${from} failed`, error));
  }

  /**
   * Fetches the call state again (after a 'call.updated' event).
   */
  async refresh() {
    if (this.#status !== 'connected') return;
    try {
      this.#applyCall(await this.#callsApi.get(this.#groupId));
    } catch {
      // Next heartbeat tries again
    }
  }

  async sendHeartbeat() {
    if (this.#status !== 'connected') return;
    try {
      this.#applyCall(await this.#callsApi.heartbeat(this.#groupId, this.#flags()));
    } catch (error) {
      // Dropped from the call (e.g. after a network outage): join again
      if (error?.status === 404) {
        const { call } = await this.#callsApi.join(this.#groupId, this.#flags()).catch(() => ({}));
        if (call) this.#applyCall(call);
      }
    }
  }

  /**
   * A participant disappeared from the call's presence channel (closed tab, lost network).
   */
  peerLeft(userId) {
    if (!this.#peers.has(userId)) return;
    this.#disconnect(userId);
    this.#participants = this.#participants.filter((participant) => participant.user_id !== userId);
    this.#emit();
  }

  setMuted(muted) {
    // Unmuting also undeafens (like Discord)
    if (!muted && this.#deafened) this.#deafened = false;
    this.#muted = muted;
    this.#media.setMuted(muted);
    this.#emit();
    this.sendHeartbeat();
  }

  setDeafened(deafened) {
    if (deafened) {
      this.#mutedBeforeDeafen = this.#muted;
      this.#muted = true;
    } else {
      this.#muted = this.#mutedBeforeDeafen;
    }
    this.#deafened = deafened;
    this.#media.setMuted(this.#muted);
    this.#emit();
    this.sendHeartbeat();
  }

  getStats(userId) {
    return this.#peers.get(userId)?.connection.getStats() ?? Promise.resolve(new Map());
  }

  #cleanup() {
    if (this.#heartbeat) this.#timers.clearInterval(this.#heartbeat);
    this.#heartbeat = null;
    this.#unsubscribe?.();
    this.#unsubscribe = null;
    [...this.#peers.keys()].forEach((userId) => this.#disconnect(userId));
    this.#media.stop();
  }

  async leave() {
    const wasIn = this.#status !== 'idle';
    this.#cleanup();
    this.#status = 'idle';
    this.#participants = [];
    this.#emit();
    if (wasIn) await this.#callsApi.leave(this.#groupId).catch(() => {});
  }
}
