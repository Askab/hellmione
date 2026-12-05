import { CAMERA, DEFAULT_SCREEN_QUALITY, SCREEN_QUALITIES } from './mediaPresets';

// The local media of a call: microphone, camera and screen share (each its own stream).
// Emits 'screenended' when the browser stops the screen share (its own "Stop sharing" bar).

const MICROPHONE = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
};

function stopStream(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

export class MediaManager extends EventTarget {
  #mediaDevices;
  #stream = null;
  #camera = null;
  #screen = null;
  #muted = false;

  constructor({ mediaDevices = globalThis.navigator?.mediaDevices } = {}) {
    super();
    this.#mediaDevices = mediaDevices;
  }

  get stream() {
    return this.#stream;
  }

  get audioTrack() {
    return this.#stream?.getAudioTracks()[0] ?? null;
  }

  get cameraStream() {
    return this.#camera;
  }

  get screenStream() {
    return this.#screen;
  }

  get canShareScreen() {
    return Boolean(this.#mediaDevices?.getDisplayMedia);
  }

  #requireUserMedia() {
    if (!this.#mediaDevices?.getUserMedia) {
      throw Object.assign(new Error('This browser does not support calls.'), { name: 'NotSupportedError' });
    }
  }

  /**
   * Asks for the microphone. Rejects with the browser's error (e.g. NotAllowedError).
   */
  async startMicrophone(deviceId) {
    this.#requireUserMedia();
    stopStream(this.#stream);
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

  async startCamera() {
    this.#requireUserMedia();
    this.stopCamera();
    this.#camera = await this.#mediaDevices.getUserMedia({
      audio: false,
      video: { width: { ideal: CAMERA.width }, height: { ideal: CAMERA.height }, frameRate: { ideal: CAMERA.frameRate } },
    });
    return this.#camera;
  }

  stopCamera() {
    stopStream(this.#camera);
    this.#camera = null;
  }

  /**
   * Asks which screen/window/tab to share. Audio comes along where the browser supports it
   * (Chrome/Edge: tab audio, on Windows the whole system audio). Rejects with NotAllowedError
   * when the user cancels the picker.
   */
  async startScreen(quality = DEFAULT_SCREEN_QUALITY) {
    if (!this.canShareScreen) {
      throw Object.assign(new Error('This browser cannot share the screen.'), { name: 'NotSupportedError' });
    }
    const preset = SCREEN_QUALITIES[quality] ?? SCREEN_QUALITIES[DEFAULT_SCREEN_QUALITY];
    this.stopScreen();

    const stream = await this.#mediaDevices.getDisplayMedia({
      video: { width: { ideal: preset.width }, height: { ideal: preset.height }, frameRate: { ideal: preset.frameRate } },
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      systemAudio: 'include',
      selfBrowserSurface: 'exclude',
      surfaceSwitching: 'include',
    });

    const [video] = stream.getVideoTracks();
    if (video) {
      video.contentHint = preset.contentHint;
      video.addEventListener('ended', () => {
        if (this.#screen !== stream) return;
        this.#screen = null;
        stopStream(stream);
        this.dispatchEvent(new Event('screenended'));
      });
    }
    this.#screen = stream;
    return stream;
  }

  stopScreen() {
    stopStream(this.#screen);
    this.#screen = null;
  }

  async listMicrophones() {
    const devices = (await this.#mediaDevices?.enumerateDevices?.()) ?? [];
    return devices.filter((device) => device.kind === 'audioinput');
  }

  stop() {
    stopStream(this.#stream);
    this.#stream = null;
    this.stopCamera();
    this.stopScreen();
  }
}
