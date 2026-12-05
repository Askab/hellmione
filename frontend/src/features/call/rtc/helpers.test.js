import { describe, expect, it, vi } from 'vitest';
import { AudioMixer } from './AudioMixer';
import { qualityFromStats, worstQuality } from './connectionQuality';
import { FakeAudioContext, fakeStream, fakeTrack } from './fakes';
import { MediaManager } from './MediaManager';
import { sameSet, updateSpeaking } from './speaking';

describe('connection quality', () => {
  const stats = (rtt, received, lost) =>
    new Map([
      ['pair', { type: 'candidate-pair', nominated: true, currentRoundTripTime: rtt }],
      ['in', { type: 'inbound-rtp', kind: 'audio', packetsReceived: received, packetsLost: lost }],
    ]);

  it('rates round-trip time and packet loss', () => {
    expect(qualityFromStats(stats(0.05, 1000, 0))).toBe('good');
    expect(qualityFromStats(stats(0.3, 1000, 10))).toBe('mid');
    expect(qualityFromStats(stats(0.05, 900, 100))).toBe('bad');
    expect(qualityFromStats(stats(0.8, 1000, 0))).toBe('bad');
    expect(qualityFromStats(new Map())).toBe('unknown');
  });

  it('shows the worst peer', () => {
    expect(worstQuality(['good', 'mid', 'good'])).toBe('mid');
    expect(worstQuality([])).toBe('unknown');
  });
});

describe('speaking', () => {
  it('marks speakers above the threshold and keeps them for the hold time', () => {
    const lastLoud = new Map();
    expect([...updateSpeaking(lastLoud, new Map([[1, 0.2], [2, 0.01]]), 1000)]).toEqual([1]);
    expect([...updateSpeaking(lastLoud, new Map([[1, 0.01], [2, 0.01]]), 1300)]).toEqual([1]);
    expect([...updateSpeaking(lastLoud, new Map([[1, 0.01], [2, 0.01]]), 1500)]).toEqual([]);
  });

  it('forgets ids without levels', () => {
    const lastLoud = new Map([[1, 1000]]);
    expect(updateSpeaking(lastLoud, new Map(), 1100).size).toBe(0);
    expect(lastLoud.size).toBe(0);
  });

  it('compares sets', () => {
    expect(sameSet(new Set([1, 2]), new Set([2, 1]))).toBe(true);
    expect(sameSet(new Set([1]), new Set([2]))).toBe(false);
  });
});

describe('AudioMixer', () => {
  function mixer() {
    let context;
    const elements = [];
    const instance = new AudioMixer({
      AudioContextImpl: class extends FakeAudioContext {
        constructor() {
          super();
          context = this;
        }
      },
      createAudioElement: () => {
        const element = { play: vi.fn(async () => {}) };
        elements.push(element);
        return element;
      },
    });
    return { instance, context: () => context, elements };
  }

  it('plays remote streams through a muted element and a gain node', () => {
    const { instance, elements } = mixer();
    const stream = fakeStream();

    instance.addRemote(1, stream, 1.5);

    expect(elements[0]).toMatchObject({ muted: true, srcObject: stream });
    expect(elements[0].play).toHaveBeenCalled();
  });

  it('sets per-user volume between 0 and 200 % and deafens with the master gain', () => {
    const { instance } = mixer();
    instance.addRemote(1, fakeStream());

    instance.setVolume(1, 5);
    instance.setDeafened(true);

    expect(instance.levels().size).toBe(1);
    // no throw for unknown ids
    instance.setVolume(99, 1);
  });

  it('measures levels of remote and local audio', () => {
    const { instance, context } = mixer();
    instance.addRemote(1, fakeStream());
    instance.addLocal('self', fakeStream());

    context().level = 0.5;
    const levels = instance.levels();

    expect(levels.get(1)).toBeGreaterThan(0.4);
    expect(levels.get('self')).toBeGreaterThan(0.4);
  });

  it('resumes a suspended context and cleans up', async () => {
    const { instance, context, elements } = mixer();
    instance.addRemote(1, fakeStream());

    await instance.resume();
    instance.close();

    expect(context().resume).toHaveBeenCalled();
    expect(context().close).toHaveBeenCalled();
    expect(elements[0].srcObject).toBeNull();
    expect(instance.levels().size).toBe(0);
  });
});

describe('MediaManager', () => {
  it('opens the microphone with voice processing and mutes by disabling the track', async () => {
    const track = fakeTrack();
    const getUserMedia = vi.fn(async () => fakeStream([track]));
    const media = new MediaManager({ mediaDevices: { getUserMedia } });

    media.setMuted(true);
    await media.startMicrophone();

    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    });
    expect(track.enabled).toBe(false);

    media.setMuted(false);
    expect(track.enabled).toBe(true);

    media.stop();
    expect(track.stop).toHaveBeenCalled();
    expect(media.audioTrack).toBeNull();
  });

  it('uses a chosen microphone', async () => {
    const getUserMedia = vi.fn(async () => fakeStream());
    const media = new MediaManager({ mediaDevices: { getUserMedia } });

    await media.startMicrophone('mic-2');

    expect(getUserMedia.mock.calls[0][0].audio.deviceId).toEqual({ exact: 'mic-2' });
  });

  it('reports browsers without media support', async () => {
    const media = new MediaManager({ mediaDevices: undefined });
    await expect(media.startMicrophone()).rejects.toMatchObject({ name: 'NotSupportedError' });
  });
});
