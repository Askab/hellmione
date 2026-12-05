// One WebRTC connection to another call participant, using the "perfect negotiation"
// pattern: both sides may (re)negotiate at any time; on an offer collision the polite
// side gives way and the impolite side ignores the incoming offer.
// https://developer.mozilla.org/docs/Web/API/WebRTC_API/Perfect_negotiation
//
// Events: 'track' ({ track, streams }), 'statechange' (connectionState), 'error'

export class PeerConnection extends EventTarget {
  #pc;
  #send;
  #makingOffer = false;
  #ignoreOffer = false;
  #pendingCandidates = [];
  #senders = new Map();
  #closed = false;

  /**
   * @param {object} options
   * @param {number} options.peerId   the other participant's user id
   * @param {boolean} options.polite  the polite side gives way on offer collisions
   * @param {RTCIceServer[]} options.iceServers
   * @param {(signal: object) => void} options.send  { type: 'offer'|'answer', sdp } or { type: 'candidate', candidate }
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
      this.dispatchEvent(Object.assign(new Event('track'), { track, streams }));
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
    this.#send({ type, sdp });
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
   * Sends a local track; `key` identifies it for replaceTrack/removeTrack ('audio', 'camera', 'screen'…).
   */
  addTrack(key, track, stream) {
    if (this.#senders.has(key)) return this.replaceTrack(key, track);
    this.#senders.set(key, this.#pc.addTrack(track, stream));
    return Promise.resolve();
  }

  // Swap a track without renegotiation (e.g. another microphone)
  async replaceTrack(key, track) {
    await this.#senders.get(key)?.replaceTrack(track);
  }

  removeTrack(key) {
    const sender = this.#senders.get(key);
    if (!sender) return;
    this.#pc.removeTrack(sender);
    this.#senders.delete(key);
  }

  getStats() {
    return this.#pc.getStats();
  }

  close() {
    this.#closed = true;
    this.#pc.close();
  }
}
