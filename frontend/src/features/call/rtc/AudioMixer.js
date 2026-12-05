// Plays remote voices through Web Audio: per-user volume (0–200 %), deafen (master
// mute) and audio levels for the speaking indicator. Also measures the local mic.

const LEVEL_FFT = 256;

export class AudioMixer {
  #context;
  #master;
  #createAudioElement;
  #sources = new Map(); // id → { element, source, analyser, gain, data }

  constructor({
    AudioContextImpl = globalThis.AudioContext ?? globalThis.webkitAudioContext,
    createAudioElement = () => new Audio(),
  } = {}) {
    this.#context = new AudioContextImpl();
    this.#master = this.#context.createGain();
    this.#master.connect(this.#context.destination);
    this.#createAudioElement = createAudioElement;
  }

  // Browsers start audio contexts suspended until a user gesture (e.g. the join click)
  resume() {
    return this.#context.state === 'suspended' ? this.#context.resume() : Promise.resolve();
  }

  #analyser(source) {
    const analyser = this.#context.createAnalyser();
    analyser.fftSize = LEVEL_FFT;
    source.connect(analyser);
    return { analyser, data: new Uint8Array(analyser.fftSize) };
  }

  /**
   * Plays a remote participant's stream (replaces an earlier one of the same id).
   */
  addRemote(id, stream, volume = 1) {
    this.remove(id);
    // A video-only stream (e.g. a screen share without audio) has nothing to play
    if (stream.getAudioTracks && stream.getAudioTracks().length === 0) return;

    // Chrome only delivers WebRTC audio of streams attached to a media element
    const element = this.#createAudioElement();
    element.muted = true;
    element.srcObject = stream;
    element.play?.().catch(() => {});

    const source = this.#context.createMediaStreamSource(stream);
    const { analyser, data } = this.#analyser(source);
    const gain = this.#context.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(this.#master);

    this.#sources.set(id, { element, source, analyser, gain, data });
  }

  /**
   * Measures the local microphone (not played back).
   */
  addLocal(id, stream) {
    this.remove(id);
    const source = this.#context.createMediaStreamSource(stream);
    this.#sources.set(id, { source, ...this.#analyser(source) });
  }

  setVolume(id, volume) {
    const entry = this.#sources.get(id);
    if (entry?.gain) entry.gain.gain.value = Math.max(0, Math.min(2, volume));
  }

  setDeafened(deafened) {
    this.#master.gain.value = deafened ? 0 : 1;
  }

  // id → level 0–1 (RMS of the waveform)
  levels() {
    const levels = new Map();
    this.#sources.forEach(({ analyser, data }, id) => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const value of data) {
        const sample = (value - 128) / 128;
        sum += sample * sample;
      }
      levels.set(id, Math.sqrt(sum / data.length));
    });
    return levels;
  }

  remove(id) {
    const entry = this.#sources.get(id);
    if (!entry) return;
    entry.source.disconnect();
    entry.gain?.disconnect();
    if (entry.element) entry.element.srcObject = null;
    this.#sources.delete(id);
  }

  close() {
    [...this.#sources.keys()].forEach((id) => this.remove(id));
    this.#context.close?.();
  }
}
