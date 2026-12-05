// One WebRTC connection to another call participant, using the "perfect negotiation"
// pattern: both sides may (re)negotiate at any time; on an offer collision the polite
// side gives way and the impolite side ignores the incoming offer.
// https://developer.mozilla.org/docs/Web/API/WebRTC_API/Perfect_negotiation
//
// Every description carries `streams` ({ streamId: 'camera' | 'screen' }) so the other side
// knows what an incoming video is; streams not listed are the microphone ('audio').
//
// Events: 'track' ({ track, streams, kind }), 'statechange' (connectionState), 'error'

export class PeerConnection extends EventTarget {
  #pc;
  #send;
  #makingOffer = false;
  #ignoreOffer = false;
  #pendingCandidates = [];
  #senders = new Map(); // key → { sender, streamId }
  #localKinds = new Map(); // streamId → kind
  #remoteKinds = new Map();
  #closed = false;

  /**
   * @param {object} options
   * @param {number} options.peerId   the other participant's user id
   * @param {boolean} options.polite  the polite side gives way on offer collisions
   * @param {RTCIceServer[]} options.iceServers
   * @param {(signal: object) => void} options.send  { type: 'offer'|'answer', sdp, streams } or { type: 'candidate', candidate }
   */
  constructor({ peerId, polite, iceServers = [], send, RTCPeerConnectionImpl = globalThis.RTCPeerConnection }) {
    super();
    this.peerId = peerId;
    this.polite = polite;
    this.#send = send;
    this.#pc = new RTCPeerConnectionImpl({ iceServers });

    this.#pc.onnegotiationneeded = () => this.#negotiate();
    this.#pc.onicecandidate = ({ candidate }) => {
      if (candidate) this.#send({ type: 'candidate', candidate: candidate.toJSON?.() ?? candidate });
    };
    this.#pc.ontrack = ({ track, streams }) => {
      const kind = this.#remoteKinds.get(streams?.[0]?.id) ?? 'audio';
      this.dispatchEvent(Object.assign(new Event('track'), { track, streams, kind }));
    };
    this.#pc.onconnectionstatechange = () => {
      const state = this.#pc.connectionState;
      // A dropped network path: look for a new one without a new call
      if (state === 'failed') this.#pc.restartIce?.();
      this.dispatchEvent(Object.assign(new Event('statechange'), { state }));
    };
  }

  get connectionState() {
    return this.#pc.connectionState;
  }

  async #negotiate() {
    try {
      this.#makingOffer = true;
      await this.#pc.setLocalDescription();
      this.#sendDescription();
    } catch (error) {
      this.#fail(error);
    } finally {
      this.#makingOffer = false;
    }
  }

  #sendDescription() {
    const { type, sdp } = this.#pc.localDescription;
    this.#send({ type, sdp, streams: Object.fromEntries(this.#localKinds) });
  }

  #fail(error) {
    if (!this.#closed) this.dispatchEvent(Object.assign(new Event('error'), { error }));
  }

  /**
   * Applies a signal from the other side. Call it in the order signals were sent.
   */
  async handleSignal(signal) {
    if (this.#closed) return;

    if (signal.type === 'candidate') {
      // Candidates can arrive before the description they belong to
      if (!this.#pc.remoteDescription) {
        this.#pendingCandidates.push(signal.candidate);
        return;
      }
      await this.#addCandidate(signal.candidate);
      return;
    }

    const description = { type: signal.type, sdp: signal.sdp };
    const collision = description.type === 'offer' && (this.#makingOffer || this.#pc.signalingState !== 'stable');
    this.#ignoreOffer = !this.polite && collision;
    if (this.#ignoreOffer) return;

    // Before the description: its tracks arrive while it is applied
    this.#remoteKinds = new Map(Object.entries(signal.streams ?? {}));

    await this.#pc.setRemoteDescription(description);

    const pending = this.#pendingCandidates.splice(0);
    for (const candidate of pending) await this.#addCandidate(candidate);

    if (description.type === 'offer') {
      await this.#pc.setLocalDescription();
      this.#sendDescription();
    }
  }

  async #addCandidate(candidate) {
    try {
      await this.#pc.addIceCandidate(candidate);
    } catch (error) {
      // Candidates of an ignored offer are expected to fail
      if (!this.#ignoreOffer) this.#fail(error);
    }
  }

  /**
   * Sends a local track; `key` identifies it for replaceTrack/removeTrack ('audio', 'camera',
   * 'screen', 'screenAudio'). `kind` ('camera'/'screen') is announced to the other side;
   * `maxBitrate` caps the video's bandwidth.
   */
  addTrack(key, track, stream, { kind, maxBitrate } = {}) {
    if (this.#senders.has(key)) return this.replaceTrack(key, track);

    const sender = maxBitrate && this.#pc.addTransceiver
      ? this.#pc.addTransceiver(track, { direction: 'sendrecv', streams: [stream], sendEncodings: [{ maxBitrate }] }).sender
      : this.#pc.addTrack(track, stream);
    this.#senders.set(key, { sender, streamId: stream?.id });
    if (kind && stream?.id) this.#localKinds.set(stream.id, kind);
    return Promise.resolve();
  }

  // Swap a track without renegotiation (e.g. another microphone)
  async replaceTrack(key, track) {
    await this.#senders.get(key)?.sender.replaceTrack(track);
  }

  removeTrack(key) {
    const entry = this.#senders.get(key);
    if (!entry) return;
    this.#pc.removeTrack(entry.sender);
    this.#senders.delete(key);
    if (![...this.#senders.values()].some((other) => other.streamId === entry.streamId)) this.#localKinds.delete(entry.streamId);
  }

  hasTrack(key) {
    return this.#senders.has(key);
  }

  getStats() {
    return this.#pc.getStats();
  }

  close() {
    this.#closed = true;
    this.#pc.close();
  }
}
