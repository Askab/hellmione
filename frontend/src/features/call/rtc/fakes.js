// Test doubles for the browser's WebRTC / Web Audio objects

export class FakeRTCPeerConnection {
  static instances = [];

  constructor(config) {
    this.config = config;
    this.signalingState = 'stable';
    this.connectionState = 'new';
    this.localDescription = null;
    this.remoteDescription = null;
    this.candidates = [];
    this.senders = [];
    this.transceivers = [];
    this.closed = false;
    this.restartIce = vi.fn();
    FakeRTCPeerConnection.instances.push(this);
  }

  async setLocalDescription() {
    const type = this.signalingState === 'have-remote-offer' ? 'answer' : 'offer';
    this.localDescription = { type, sdp: `${type}-sdp` };
    this.signalingState = type === 'offer' ? 'have-local-offer' : 'stable';
  }

  async setRemoteDescription(description) {
    this.remoteDescription = description;
    this.signalingState = description.type === 'offer' ? 'have-remote-offer' : 'stable';
  }

  async addIceCandidate(candidate) {
    if (!this.remoteDescription) throw new Error('No remote description');
    this.candidates.push(candidate);
  }

  addTrack(track, stream) {
    const sender = { track, stream, replaceTrack: vi.fn(async (next) => { sender.track = next; }) };
    this.senders.push(sender);
    return sender;
  }

  addTransceiver(track, init) {
    const sender = this.addTrack(track, init.streams?.[0]);
    const transceiver = { sender, init };
    this.transceivers.push(transceiver);
    return transceiver;
  }

  removeTrack(sender) {
    this.senders = this.senders.filter((item) => item !== sender);
  }

  getStats() {
    return Promise.resolve(new Map());
  }

  close() {
    this.closed = true;
  }
}

class FakeNode {
  constructor(kind) {
    this.kind = kind;
    this.connections = [];
    this.disconnect = vi.fn();
    this.gain = { value: 1 };
  }

  connect(node) {
    this.connections.push(node);
  }
}

export class FakeAudioContext {
  constructor() {
    this.state = 'suspended';
    this.destination = new FakeNode('destination');
    this.resume = vi.fn(async () => { this.state = 'running'; });
    this.close = vi.fn();
    this.level = 0;
  }

  createGain() {
    return new FakeNode('gain');
  }

  createMediaStreamSource(stream) {
    const node = new FakeNode('source');
    node.stream = stream;
    return node;
  }

  createAnalyser() {
    const node = new FakeNode('analyser');
    const context = this;
    node.getByteTimeDomainData = (data) => data.fill(Math.round(128 + context.level * 127));
    return node;
  }
}

export function fakeTrack(kind = 'audio') {
  const track = new EventTarget();
  return Object.assign(track, { kind, enabled: true, contentHint: '', stop: vi.fn() });
}

let streamIds = 0;
export function fakeStream(tracks = [fakeTrack()], id = `stream-${++streamIds}`) {
  const stream = new EventTarget();
  return Object.assign(stream, {
    id,
    getTracks: () => tracks,
    getAudioTracks: () => tracks.filter((track) => track.kind === 'audio'),
    getVideoTracks: () => tracks.filter((track) => track.kind === 'video'),
  });
}
