import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeRTCPeerConnection, fakeStream, fakeTrack } from './fakes';
import { PeerConnection } from '../../../../src/features/call/rtc/PeerConnection';

function create(polite = true) {
  const send = vi.fn();
  const peer = new PeerConnection({ peerId: 2, polite, iceServers: [{ urls: 'stun:x' }], send, RTCPeerConnectionImpl: FakeRTCPeerConnection });
  return { peer, send, pc: FakeRTCPeerConnection.instances.at(-1) };
}

describe('PeerConnection', () => {
  beforeEach(() => {
    FakeRTCPeerConnection.instances = [];
  });

  it('passes the ICE servers to the browser', () => {
    const { pc } = create();
    expect(pc.config).toEqual({ iceServers: [{ urls: 'stun:x' }] });
  });

  it('sends an offer when negotiation is needed', async () => {
    const { pc, send } = create();

    await pc.onnegotiationneeded();

    expect(send).toHaveBeenCalledWith({ type: 'offer', sdp: 'offer-sdp', streams: {} });
  });

  it('answers an incoming offer', async () => {
    const { peer, pc, send } = create();

    await peer.handleSignal({ type: 'offer', sdp: 'remote-offer' });

    expect(pc.remoteDescription).toEqual({ type: 'offer', sdp: 'remote-offer' });
    expect(send).toHaveBeenCalledWith({ type: 'answer', sdp: 'answer-sdp', streams: {} });
  });

  it('keeps candidates that arrive before the description and applies them after', async () => {
    const { peer, pc } = create();

    await peer.handleSignal({ type: 'candidate', candidate: { candidate: 'c1' } });
    expect(pc.candidates).toEqual([]);

    await peer.handleSignal({ type: 'offer', sdp: 'remote-offer' });
    await peer.handleSignal({ type: 'candidate', candidate: { candidate: 'c2' } });

    expect(pc.candidates).toEqual([{ candidate: 'c1' }, { candidate: 'c2' }]);
  });

  it('the impolite side ignores a colliding offer', async () => {
    const { peer, pc, send } = create(false);
    await pc.onnegotiationneeded(); // our own offer is out
    send.mockClear();

    await peer.handleSignal({ type: 'offer', sdp: 'their-offer' });

    expect(pc.remoteDescription).toBeNull();
    expect(send).not.toHaveBeenCalled();
  });

  it('the polite side accepts a colliding offer and answers', async () => {
    const { peer, pc, send } = create(true);
    await pc.onnegotiationneeded();
    send.mockClear();

    await peer.handleSignal({ type: 'offer', sdp: 'their-offer' });

    expect(pc.remoteDescription).toEqual({ type: 'offer', sdp: 'their-offer' });
    expect(send).toHaveBeenCalledWith({ type: 'answer', sdp: 'answer-sdp', streams: {} });
  });

  it('does not report failed candidates of an ignored offer', async () => {
    const { peer, pc } = create(false);
    const onError = vi.fn();
    peer.addEventListener('error', onError);
    await pc.onnegotiationneeded();
    await peer.handleSignal({ type: 'answer', sdp: 'answer' });
    pc.addIceCandidate = vi.fn().mockRejectedValue(new Error('bad'));
    pc.signalingState = 'have-local-offer';

    await peer.handleSignal({ type: 'offer', sdp: 'colliding' });
    await peer.handleSignal({ type: 'candidate', candidate: { candidate: 'c' } });

    expect(onError).not.toHaveBeenCalled();
  });

  it('sends ICE candidates', () => {
    const { pc, send } = create();

    pc.onicecandidate({ candidate: { toJSON: () => ({ candidate: 'c', sdpMid: '0' }) } });
    pc.onicecandidate({ candidate: null });

    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ type: 'candidate', candidate: { candidate: 'c', sdpMid: '0' } });
  });

  it('re-emits remote tracks and connection state, restarting ICE on failure', () => {
    const { peer, pc } = create();
    const onTrack = vi.fn();
    const onState = vi.fn();
    peer.addEventListener('track', onTrack);
    peer.addEventListener('statechange', onState);

    pc.ontrack({ track: 't', streams: ['s'] });
    pc.connectionState = 'failed';
    pc.onconnectionstatechange();

    expect(onTrack.mock.calls[0][0]).toMatchObject({ track: 't', streams: ['s'] });
    expect(onState.mock.calls[0][0]).toMatchObject({ state: 'failed' });
    expect(pc.restartIce).toHaveBeenCalled();
  });

  it('adds, replaces and removes local tracks by key', async () => {
    const { peer, pc } = create();
    const mic = fakeTrack();
    const other = fakeTrack();

    await peer.addTrack('audio', mic, fakeStream([mic]));
    expect(pc.senders).toHaveLength(1);

    await peer.replaceTrack('audio', other);
    expect(pc.senders[0].track).toBe(other);

    peer.removeTrack('audio');
    expect(pc.senders).toHaveLength(0);
  });

  it('ignores signals after closing', async () => {
    const { peer, pc } = create();
    peer.close();

    await peer.handleSignal({ type: 'offer', sdp: 'x' });

    expect(pc.closed).toBe(true);
    expect(pc.remoteDescription).toBeNull();
  });

  it('announces which local stream is the camera / screen and caps the video bitrate', async () => {
    const { peer, pc, send } = create();
    const mic = fakeStream([fakeTrack()], 'mic');
    const camera = fakeStream([fakeTrack('video')], 'cam');

    await peer.addTrack('audio', mic.getTracks()[0], mic);
    await peer.addTrack('camera', camera.getTracks()[0], camera, { kind: 'camera', maxBitrate: 600_000 });
    await pc.onnegotiationneeded();

    expect(send).toHaveBeenLastCalledWith({ type: 'offer', sdp: 'offer-sdp', streams: { cam: 'camera' } });
    expect(pc.transceivers[0].init).toEqual({ direction: 'sendrecv', streams: [camera], sendEncodings: [{ maxBitrate: 600_000 }] });
    expect(peer.hasTrack('camera')).toBe(true);

    peer.removeTrack('camera');
    await pc.onnegotiationneeded();

    expect(send).toHaveBeenLastCalledWith({ type: 'offer', sdp: 'offer-sdp', streams: {} });
    expect(peer.hasTrack('camera')).toBe(false);
  });

  it('keeps the stream kind while another track of it is still sent', async () => {
    const { peer, pc, send } = create();
    const screen = fakeStream([fakeTrack('video'), fakeTrack('audio')], 'scr');

    await peer.addTrack('screen', screen.getTracks()[0], screen, { kind: 'screen', maxBitrate: 1 });
    await peer.addTrack('screenAudio', screen.getTracks()[1], screen, { kind: 'screen' });
    peer.removeTrack('screen');
    await pc.onnegotiationneeded();

    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({ streams: { scr: 'screen' } }));
  });

  it('tells the kind of remote tracks from the description that brought them', async () => {
    const { peer, pc } = create();
    const onTrack = vi.fn();
    peer.addEventListener('track', onTrack);

    await peer.handleSignal({ type: 'offer', sdp: 'x', streams: { cam: 'camera', scr: 'screen' } });
    pc.ontrack({ track: 't1', streams: [{ id: 'cam' }] });
    pc.ontrack({ track: 't2', streams: [{ id: 'scr' }] });
    pc.ontrack({ track: 't3', streams: [{ id: 'mic' }] });

    expect(onTrack.mock.calls.map(([event]) => event.kind)).toEqual(['camera', 'screen', 'audio']);
  });
});
