import { cameraBitrate, DEFAULT_SCREEN_QUALITY, SCREEN_QUALITIES } from './mediaPresets';
import { PeerConnection } from './PeerConnection';

const HEARTBEAT_MS = 15000;

const EMPTY = {
  status: 'idle',
  groupId: null,
  participants: [],
  muted: false,
  deafened: false,
  camera: false,
  screen: false,
  error: null,
};

// One group call from this browser: joins/leaves through the API, keeps a PeerConnection
// to every other participant (mesh), sends heartbeats and relays signals in order.
//
// Media: the microphone goes to everyone, the camera too; a screen share only goes to the
// participants who asked to watch it ('watch' signal), like Discord – in a mesh every
// viewer costs the sharer a full upload.
//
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
  #peers = new Map(); // userId → { connection, streams: { audio, camera, screen }, state, queue }
  #participants = [];
  #status = 'idle';
  #muted = false;
  #deafened = false;
  #mutedBeforeDeafen = false;
  #camera = false;
  #screenQuality = null; // set while sharing
  #watchers = new Set(); // who receives my screen share
  #watching = new Set(); // whose screen share I receive
  #error = null;
  #heartbeat = null;
  #unsubscribe = null;
  #onScreenEnded = () => this.stopScreenShare();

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

  get #sharing() {
    return this.#screenQuality !== null;
  }

  snapshot() {
    if (this.#status === 'idle' && !this.#error) return { ...EMPTY, muted: this.#muted, deafened: this.#deafened };
    return {
      status: this.#status,
      groupId: this.#groupId,
      muted: this.#muted,
      deafened: this.#deafened,
      camera: this.#camera,
      screen: this.#sharing,
      screenQuality: this.#screenQuality,
      error: this.#error,
      participants: this.#participants.map((participant) => {
        const self = participant.user_id === this.#selfId;
        if (self) {
          return {
            ...participant,
            self: true,
            camera: this.#camera,
            screen: this.#sharing,
            stream: null,
            cameraStream: this.#camera ? this.#media.cameraStream : null,
            screenStream: this.#sharing ? this.#media.screenStream : null,
            watching: false,
            connectionState: 'connected',
          };
        }
        const peer = this.#peers.get(participant.user_id);
        const watching = this.#watching.has(participant.user_id);
        return {
          ...participant,
          self: false,
          stream: peer?.streams.audio ?? null,
          cameraStream: participant.camera ? (peer?.streams.camera ?? null) : null,
          screenStream: participant.screen && watching ? (peer?.streams.screen ?? null) : null,
          watching,
          connectionState: peer?.state ?? 'new',
        };
      }),
    };
  }

  #emit() {
    this.dispatchEvent(new Event('change'));
  }

  #flags() {
    return { muted: this.#muted, deafened: this.#deafened, camera: this.#camera, screen: this.#sharing };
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
      this.#media.addEventListener?.('screenended', this.#onScreenEnded);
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

    this.#participants.forEach(({ user_id: userId, screen }) => {
      if (userId !== this.#selfId && !this.#peers.has(userId)) this.#connect(userId);
      // Their screen share ended: nothing to watch any more
      if (!screen && this.#watching.has(userId)) this.#stopWatchingLocally(userId);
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
    const peer = { connection, streams: {}, state: 'new', queue: Promise.resolve() };
    this.#peers.set(userId, peer);

    connection.addEventListener('track', ({ track, streams, kind = 'audio' }) => {
      const stream = streams?.[0] ?? new MediaStream([track]);
      peer.streams[kind] = stream;
      // The sender stopped this video (camera off, stopped sharing)
      stream.addEventListener?.('removetrack', () => {
        if (stream.getTracks().length === 0 && peer.streams[kind] === stream) {
          delete peer.streams[kind];
          this.#emit();
        }
      });
      this.#emit();
    });
    connection.addEventListener('error', ({ error }) => console.warn(`[call] connection to user ${userId}`, error));
    connection.addEventListener('statechange', ({ state }) => {
      peer.state = state;
      this.#emit();
    });

    const track = this.#media.audioTrack;
    if (track) connection.addTrack('audio', track, this.#media.stream);
    if (this.#camera) this.#sendCamera(connection);
    return peer;
  }

  #disconnect(userId) {
    this.#peers.get(userId)?.connection.close();
    this.#peers.delete(userId);
    this.#watchers.delete(userId);
    this.#watching.delete(userId);
  }

  // Signals of a peer are handled one after the other (an SDP must be fetched first)
  #handleSignal({ from, resolve }) {
    if (this.#status !== 'connected' || from === this.#selfId) return;

    // A newcomer may signal before our call state knows about them
    const peer = this.#peers.get(from) ?? this.#connect(from);
    peer.queue = peer.queue
      .then(() => resolve())
      .then((signal) => {
        if (signal.type === 'watch') return this.#addWatcher(from);
        if (signal.type === 'unwatch') return this.#removeWatcher(from);
        return peer.connection.handleSignal(signal);
      })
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

  // --- Camera -------------------------------------------------------------------------

  #sendCamera(connection) {
    const stream = this.#media.cameraStream;
    const track = stream?.getVideoTracks()[0];
    if (!track) return;
    connection.addTrack('camera', track, stream, { kind: 'camera', maxBitrate: cameraBitrate(this.#peers.size) });
  }

  /**
   * Turns the camera on (asks for permission) or off. Rejects with the browser's error.
   */
  async setCamera(on) {
    if (this.#status !== 'connected' || on === this.#camera) return;

    if (on) {
      await this.#media.startCamera();
      this.#camera = true;
      this.#peers.forEach(({ connection }) => this.#sendCamera(connection));
    } else {
      this.#camera = false;
      this.#peers.forEach(({ connection }) => connection.removeTrack('camera'));
      this.#media.stopCamera();
    }
    this.#emit();
    this.sendHeartbeat();
  }

  // --- Screen share -------------------------------------------------------------------

  /**
   * Asks which screen to share (rejects with NotAllowedError when the picker is cancelled).
   * Viewers receive it after they ask for it.
   */
  async startScreenShare(quality = DEFAULT_SCREEN_QUALITY) {
    if (this.#status !== 'connected') return;
    await this.#media.startScreen(quality);
    // Sharing again (other screen/quality): earlier viewers have to click "Watch" again
    this.#stopSendingScreen();
    this.#screenQuality = SCREEN_QUALITIES[quality] ? quality : DEFAULT_SCREEN_QUALITY;
    this.#emit();
    this.sendHeartbeat();
  }

  stopScreenShare() {
    if (!this.#sharing) return;
    this.#stopSendingScreen();
    this.#screenQuality = null;
    this.#media.stopScreen();
    this.#emit();
    this.sendHeartbeat();
  }

  #stopSendingScreen() {
    this.#watchers.forEach((userId) => this.#removeScreenTracks(userId));
    this.#watchers.clear();
  }

  #addWatcher(userId) {
    const stream = this.#media.screenStream;
    const peer = this.#peers.get(userId);
    if (!this.#sharing || !stream || !peer || this.#watchers.has(userId)) return;

    this.#watchers.add(userId);
    const { maxBitrate } = SCREEN_QUALITIES[this.#screenQuality];
    const [video] = stream.getVideoTracks();
    const [audio] = stream.getAudioTracks();
    if (video) peer.connection.addTrack('screen', video, stream, { kind: 'screen', maxBitrate });
    if (audio) peer.connection.addTrack('screenAudio', audio, stream, { kind: 'screen' });
  }

  #removeWatcher(userId) {
    if (!this.#watchers.delete(userId)) return;
    this.#removeScreenTracks(userId);
  }

  #removeScreenTracks(userId) {
    const connection = this.#peers.get(userId)?.connection;
    connection?.removeTrack('screen');
    connection?.removeTrack('screenAudio');
  }

  /**
   * Asks a participant for their screen share (shown once their video arrives).
   */
  watch(userId) {
    const participant = this.#participants.find((item) => item.user_id === userId);
    if (this.#status !== 'connected' || !participant?.screen || this.#watching.has(userId)) return;
    this.#watching.add(userId);
    this.#signaling.send(userId, { type: 'watch' }).catch(() => {});
    this.#emit();
  }

  stopWatching(userId) {
    if (!this.#watching.has(userId)) return;
    this.#stopWatchingLocally(userId);
    this.#signaling.send(userId, { type: 'unwatch' }).catch(() => {});
    this.#emit();
  }

  #stopWatchingLocally(userId) {
    this.#watching.delete(userId);
    const peer = this.#peers.get(userId);
    if (peer) delete peer.streams.screen;
  }

  getStats(userId) {
    return this.#peers.get(userId)?.connection.getStats() ?? Promise.resolve(new Map());
  }

  #cleanup() {
    if (this.#heartbeat) this.#timers.clearInterval(this.#heartbeat);
    this.#heartbeat = null;
    this.#unsubscribe?.();
    this.#unsubscribe = null;
    this.#media.removeEventListener?.('screenended', this.#onScreenEnded);
    [...this.#peers.keys()].forEach((userId) => this.#disconnect(userId));
    this.#camera = false;
    this.#screenQuality = null;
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
