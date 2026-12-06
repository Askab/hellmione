import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventBus } from '../../../../src/realtime/EventBus';
import { CallSession } from '../../../../src/features/call/rtc/CallSession';
import { fakeStream, fakeTrack } from './fakes';
import { SignalingChannel } from '../../../../src/features/call/rtc/SignalingChannel';

const SELF = 2;

function callOf(...userIds) {
  return { group_id: 5, started_at: 1, participants: userIds.map((id) => ({ user_id: id, muted: false, deafened: false, camera: false, screen: false })) };
}

function fakePeer(options) {
  const peer = new EventTarget();
  Object.assign(peer, options, {
    addTrack: vi.fn(),
    removeTrack: vi.fn(),
    handleSignal: vi.fn(async () => {}),
    close: vi.fn(),
    getStats: vi.fn(async () => new Map()),
  });
  return peer;
}

function setup({ joinCall = callOf(1, SELF) } = {}) {
  const track = fakeTrack();
  const stream = fakeStream([track]);
  const cameraStream = fakeStream([fakeTrack('video')], 'cam');
  const screenStream = fakeStream([fakeTrack('video'), fakeTrack('audio')], 'scr');
  const media = new EventTarget();
  Object.assign(media, {
    cameraOn: false,
    screenOn: false,
    startMicrophone: vi.fn(async () => stream),
    setMuted: vi.fn(),
    startCamera: vi.fn(async () => { media.cameraOn = true; return cameraStream; }),
    stopCamera: vi.fn(() => { media.cameraOn = false; }),
    startScreen: vi.fn(async () => { media.screenOn = true; return screenStream; }),
    stopScreen: vi.fn(() => { media.screenOn = false; }),
    stop: vi.fn(),
  });
  Object.defineProperties(media, {
    audioTrack: { get: () => track },
    stream: { get: () => stream },
    cameraStream: { get: () => (media.cameraOn ? cameraStream : null) },
    screenStream: { get: () => (media.screenOn ? screenStream : null) },
  });
  const callsApi = {
    join: vi.fn(async () => ({ call: joinCall, ice_servers: [{ urls: 'stun:x' }] })),
    get: vi.fn(async () => joinCall),
    heartbeat: vi.fn(async () => joinCall),
    leave: vi.fn(async () => null),
    sendSignal: vi.fn(async () => null),
    takeSignal: vi.fn(async () => ({ type: 'offer', sdp: 'their-offer' })),
  };
  const bus = new EventBus();
  const peers = new Map();
  const timers = { setInterval: vi.fn(() => 1), clearInterval: vi.fn() };
  const session = new CallSession({
    groupId: 5,
    selfId: SELF,
    callsApi,
    signaling: new SignalingChannel({ groupId: 5, callsApi, bus }),
    media,
    createPeer: (options) => {
      const peer = fakePeer(options);
      peers.set(options.peerId, peer);
      return peer;
    },
    timers,
  });
  return { session, media, callsApi, bus, peers, timers, track, cameraStream, screenStream };
}

describe('CallSession', () => {
  let ctx;

  beforeEach(() => {
    ctx = setup();
  });

  it('joins: microphone, API, a connection to every other participant', async () => {
    await ctx.session.join();

    expect(ctx.media.startMicrophone).toHaveBeenCalled();
    expect(ctx.callsApi.join).toHaveBeenCalledWith(5, { muted: false, deafened: false, camera: false, screen: false });
    expect([...ctx.peers.keys()]).toEqual([1]);
    const peer = ctx.peers.get(1);
    expect(peer.polite).toBe(true); // 2 > 1
    expect(peer.iceServers).toEqual([{ urls: 'stun:x' }]);
    expect(peer.addTrack).toHaveBeenCalledWith('audio', ctx.track, ctx.media.stream);

    const snapshot = ctx.session.snapshot();
    expect(snapshot.status).toBe('connected');
    expect(snapshot.participants.map((p) => [p.user_id, p.self])).toEqual([[1, false], [SELF, true]]);
    expect(ctx.timers.setInterval).toHaveBeenCalledWith(expect.any(Function), 15000);
  });

  it('does not join when the microphone is denied', async () => {
    ctx.media.startMicrophone.mockRejectedValue(Object.assign(new Error('denied'), { name: 'NotAllowedError' }));

    await expect(ctx.session.join()).rejects.toThrow('denied');

    expect(ctx.callsApi.join).not.toHaveBeenCalled();
    expect(ctx.session.snapshot()).toMatchObject({ status: 'idle', error: expect.any(Error) });
  });

  it('connects to newcomers and drops leavers on refresh', async () => {
    await ctx.session.join();
    ctx.callsApi.get.mockResolvedValue(callOf(SELF, 3));

    await ctx.session.refresh();

    expect(ctx.peers.get(1).close).toHaveBeenCalled();
    expect(ctx.peers.has(3)).toBe(true);
    expect(ctx.peers.get(3).polite).toBe(false); // 2 < 3
  });

  it('handles signals of a peer in order, fetching SDPs from the mailbox', async () => {
    await ctx.session.join();
    let release;
    ctx.callsApi.takeSignal.mockImplementation(() => new Promise((resolve) => { release = () => resolve({ type: 'offer', sdp: 'sdp' }); }));

    ctx.bus.emit('call.signal', { group_id: 5, from: 1, type: 'offer', signal_id: 'abc' });
    ctx.bus.emit('call.signal', { group_id: 5, from: 1, type: 'candidate', candidate: { candidate: 'c' } });
    await Promise.resolve();
    expect(ctx.peers.get(1).handleSignal).not.toHaveBeenCalled();

    release();
    await vi.waitFor(() => expect(ctx.peers.get(1).handleSignal).toHaveBeenCalledTimes(2));
    expect(ctx.callsApi.takeSignal).toHaveBeenCalledWith('abc');
    expect(ctx.peers.get(1).handleSignal.mock.calls.map(([signal]) => signal.type)).toEqual(['offer', 'candidate']);
  });

  it('ignores signals of other groups and creates a peer for unknown senders', async () => {
    await ctx.session.join();

    ctx.bus.emit('call.signal', { group_id: 6, from: 9, type: 'candidate', candidate: {} });
    ctx.bus.emit('call.signal', { group_id: 5, from: 7, type: 'candidate', candidate: {} });

    expect(ctx.peers.has(9)).toBe(false);
    expect(ctx.peers.has(7)).toBe(true);
  });

  it('sends signals of a peer to that user', async () => {
    await ctx.session.join();

    ctx.peers.get(1).send({ type: 'offer', sdp: 'x' });

    expect(ctx.callsApi.sendSignal).toHaveBeenCalledWith(5, 1, { type: 'offer', sdp: 'x' });
  });

  it('exposes remote streams and connection state', async () => {
    await ctx.session.join();
    const stream = fakeStream();

    ctx.peers.get(1).dispatchEvent(Object.assign(new Event('track'), { track: {}, streams: [stream] }));
    ctx.peers.get(1).dispatchEvent(Object.assign(new Event('statechange'), { state: 'connected' }));

    const other = ctx.session.snapshot().participants.find((p) => p.user_id === 1);
    expect(other.stream).toBe(stream);
    expect(other.connectionState).toBe('connected');
  });

  it('mute and deafen: deafen mutes the mic too and restores it after', async () => {
    await ctx.session.join();

    ctx.session.setMuted(true);
    expect(ctx.media.setMuted).toHaveBeenLastCalledWith(true);
    expect(ctx.callsApi.heartbeat).toHaveBeenLastCalledWith(5, expect.objectContaining({ muted: true, deafened: false }));

    ctx.session.setMuted(false);
    ctx.session.setDeafened(true);
    expect(ctx.session.snapshot()).toMatchObject({ muted: true, deafened: true });

    ctx.session.setDeafened(false);
    expect(ctx.session.snapshot()).toMatchObject({ muted: false, deafened: false });

    ctx.session.setDeafened(true);
    ctx.session.setMuted(false); // unmuting also undeafens
    expect(ctx.session.snapshot()).toMatchObject({ muted: false, deafened: false });
  });

  it('joins again when the heartbeat says we were dropped', async () => {
    await ctx.session.join();
    ctx.callsApi.heartbeat.mockRejectedValue(Object.assign(new Error('gone'), { status: 404 }));

    await ctx.session.sendHeartbeat();

    expect(ctx.callsApi.join).toHaveBeenCalledTimes(2);
  });

  it('drops a peer that left the presence channel', async () => {
    await ctx.session.join();

    ctx.session.peerLeft(1);

    expect(ctx.peers.get(1).close).toHaveBeenCalled();
    expect(ctx.session.snapshot().participants.map((p) => p.user_id)).toEqual([SELF]);
  });

  it('leaves: closes everything and tells the server', async () => {
    await ctx.session.join();

    await ctx.session.leave();

    expect(ctx.peers.get(1).close).toHaveBeenCalled();
    expect(ctx.media.stop).toHaveBeenCalled();
    expect(ctx.timers.clearInterval).toHaveBeenCalledWith(1);
    expect(ctx.callsApi.leave).toHaveBeenCalledWith(5);
    expect(ctx.session.snapshot().status).toBe('idle');

    // No more signals after leaving
    ctx.bus.emit('call.signal', { group_id: 5, from: 3, type: 'candidate', candidate: {} });
    expect(ctx.peers.has(3)).toBe(false);
  });

  it('emits change events', async () => {
    const onChange = vi.fn();
    ctx.session.addEventListener('change', onChange);

    await ctx.session.join();

    expect(onChange).toHaveBeenCalled();
  });

  describe('camera', () => {
    it('sends the camera to everyone, also to later newcomers, and tells the server', async () => {
      await ctx.session.join();

      await ctx.session.setCamera(true);

      const [video] = ctx.cameraStream.getVideoTracks();
      expect(ctx.peers.get(1).addTrack).toHaveBeenCalledWith('camera', video, ctx.cameraStream, { kind: 'camera', maxBitrate: 600_000 });
      expect(ctx.callsApi.heartbeat).toHaveBeenLastCalledWith(5, expect.objectContaining({ camera: true }));
      const self = ctx.session.snapshot().participants.find((p) => p.self);
      expect(self).toMatchObject({ camera: true, cameraStream: ctx.cameraStream });

      ctx.callsApi.get.mockResolvedValue(callOf(1, SELF, 3));
      await ctx.session.refresh();
      expect(ctx.peers.get(3).addTrack).toHaveBeenCalledWith('camera', video, ctx.cameraStream, expect.objectContaining({ kind: 'camera' }));
    });

    it('turns the camera off', async () => {
      await ctx.session.join();
      await ctx.session.setCamera(true);

      await ctx.session.setCamera(false);

      expect(ctx.peers.get(1).removeTrack).toHaveBeenCalledWith('camera');
      expect(ctx.media.stopCamera).toHaveBeenCalled();
      expect(ctx.session.snapshot().camera).toBe(false);
    });

    it('stays off when the camera is denied', async () => {
      await ctx.session.join();
      ctx.media.startCamera.mockRejectedValue(Object.assign(new Error('denied'), { name: 'NotAllowedError' }));

      await expect(ctx.session.setCamera(true)).rejects.toThrow('denied');

      expect(ctx.session.snapshot().camera).toBe(false);
      expect(ctx.peers.get(1).addTrack).toHaveBeenCalledTimes(1); // the microphone only
    });

    it("shows a participant's camera while their camera flag is on", async () => {
      ctx = setup({ joinCall: { ...callOf(1, SELF), participants: [{ user_id: 1, camera: true }, { user_id: SELF }] } });
      await ctx.session.join();
      const video = fakeStream([fakeTrack('video')], 'their-cam');

      ctx.peers.get(1).dispatchEvent(Object.assign(new Event('track'), { track: {}, streams: [video], kind: 'camera' }));

      expect(ctx.session.snapshot().participants[0].cameraStream).toBe(video);
    });
  });

  describe('screen share', () => {
    const sharing = () => ({ ...callOf(1, SELF), participants: [{ user_id: 1, screen: true }, { user_id: SELF }] });

    it('shares to nobody until someone asks to watch', async () => {
      await ctx.session.join();

      await ctx.session.startScreenShare('1080p');

      expect(ctx.media.startScreen).toHaveBeenCalledWith('1080p');
      expect(ctx.peers.get(1).addTrack).toHaveBeenCalledTimes(1); // the microphone only
      expect(ctx.session.snapshot()).toMatchObject({ screen: true, screenQuality: '1080p' });
      expect(ctx.callsApi.heartbeat).toHaveBeenLastCalledWith(5, expect.objectContaining({ screen: true }));
    });

    it('sends video and audio to a viewer, and stops on unwatch', async () => {
      await ctx.session.join();
      await ctx.session.startScreenShare('720p');
      const [video] = ctx.screenStream.getVideoTracks();
      const [audio] = ctx.screenStream.getAudioTracks();

      ctx.bus.emit('call.signal', { group_id: 5, from: 1, type: 'watch' });
      await vi.waitFor(() => expect(ctx.peers.get(1).addTrack).toHaveBeenCalledTimes(3));

      expect(ctx.peers.get(1).addTrack).toHaveBeenCalledWith('screen', video, ctx.screenStream, { kind: 'screen', maxBitrate: 1_500_000 });
      expect(ctx.peers.get(1).addTrack).toHaveBeenCalledWith('screenAudio', audio, ctx.screenStream, { kind: 'screen' });
      expect(ctx.peers.get(1).handleSignal).not.toHaveBeenCalled();

      ctx.bus.emit('call.signal', { group_id: 5, from: 1, type: 'unwatch' });
      await vi.waitFor(() => expect(ctx.peers.get(1).removeTrack).toHaveBeenCalledWith('screen'));
      expect(ctx.peers.get(1).removeTrack).toHaveBeenCalledWith('screenAudio');
    });

    it('ignores watch requests while not sharing', async () => {
      await ctx.session.join();

      ctx.bus.emit('call.signal', { group_id: 5, from: 1, type: 'watch' });
      await Promise.resolve();
      await Promise.resolve();

      expect(ctx.peers.get(1).addTrack).toHaveBeenCalledTimes(1);
    });

    it('stops sending to every viewer when the share stops (also from the browser bar)', async () => {
      await ctx.session.join();
      await ctx.session.startScreenShare();
      ctx.bus.emit('call.signal', { group_id: 5, from: 1, type: 'watch' });
      await vi.waitFor(() => expect(ctx.peers.get(1).addTrack).toHaveBeenCalledTimes(3));

      ctx.media.dispatchEvent(new Event('screenended'));

      expect(ctx.peers.get(1).removeTrack).toHaveBeenCalledWith('screen');
      expect(ctx.media.stopScreen).toHaveBeenCalled();
      expect(ctx.session.snapshot().screen).toBe(false);
      expect(ctx.callsApi.heartbeat).toHaveBeenLastCalledWith(5, expect.objectContaining({ screen: false }));
    });

    it('stays off when the picker is cancelled', async () => {
      await ctx.session.join();
      ctx.media.startScreen.mockRejectedValue(Object.assign(new Error('cancelled'), { name: 'NotAllowedError' }));

      await expect(ctx.session.startScreenShare()).rejects.toThrow('cancelled');

      expect(ctx.session.snapshot().screen).toBe(false);
    });

    it('watches a share: asks for it and shows the video when it arrives', async () => {
      ctx = setup({ joinCall: sharing() });
      await ctx.session.join();
      const screen = fakeStream([fakeTrack('video')], 'their-screen');

      ctx.session.watch(1);

      expect(ctx.callsApi.sendSignal).toHaveBeenCalledWith(5, 1, { type: 'watch' });
      expect(ctx.session.snapshot().participants[0]).toMatchObject({ watching: true, screenStream: null });

      ctx.peers.get(1).dispatchEvent(Object.assign(new Event('track'), { track: {}, streams: [screen], kind: 'screen' }));
      expect(ctx.session.snapshot().participants[0].screenStream).toBe(screen);

      ctx.session.stopWatching(1);
      expect(ctx.callsApi.sendSignal).toHaveBeenLastCalledWith(5, 1, { type: 'unwatch' });
      expect(ctx.session.snapshot().participants[0]).toMatchObject({ watching: false, screenStream: null });
    });

    it('cannot watch someone who is not sharing', async () => {
      await ctx.session.join();

      ctx.session.watch(1);

      expect(ctx.callsApi.sendSignal).not.toHaveBeenCalled();
    });

    it('stops watching when their share ends', async () => {
      ctx = setup({ joinCall: sharing() });
      await ctx.session.join();
      ctx.session.watch(1);
      ctx.callsApi.get.mockResolvedValue(callOf(1, SELF));

      await ctx.session.refresh();

      expect(ctx.session.snapshot().participants[0].watching).toBe(false);
    });
  });
});
