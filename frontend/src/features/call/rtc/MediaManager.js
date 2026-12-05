// The local microphone (and later camera / screen) of a call.

const MICROPHONE = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

export class MediaManager {
  #mediaDevices;
  #stream = null;
  #muted = false;

  constructor({ mediaDevices = globalThis.navigator?.mediaDevices } = {}) {
    this.#mediaDevices = mediaDevices;
  }

  get stream() {
    return this.#stream;
  }

  get audioTrack() {
    return this.#stream?.getAudioTracks()[0] ?? null;
  }

  /**
   * Asks for the microphone. Rejects with the browser's error (e.g. NotAllowedError).
   */
  async startMicrophone(deviceId) {
    if (!this.#mediaDevices?.getUserMedia) {
      throw Object.assign(new Error('This browser does not support calls.'), { name: 'NotSupportedError' });
    }
    this.stop();
    this.#stream = await this.#mediaDevices.getUserMedia({
      audio: deviceId ? { ...MICROPHONE, deviceId: { exact: deviceId } } : MICROPHONE,
      video: false,
    });
    this.#applyMute();
    return this.#stream;
  }

  setMuted(muted) {
    this.#muted = muted;
    this.#applyMute();
  }

  #applyMute() {
    this.#stream?.getAudioTracks().forEach((track) => {
      track.enabled = !this.#muted;
    });
  }

  async listMicrophones() {
    const devices = (await this.#mediaDevices?.enumerateDevices?.()) ?? [];
    return devices.filter((device) => device.kind === 'audioinput');
  }

  stop() {
    this.#stream?.getTracks().forEach((track) => track.stop());
    this.#stream = null;
  }
}
