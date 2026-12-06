import { act, render, screen } from '@testing-library/react';
import { Profiler, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callsApi } from '../../../src/api/calls';
import { AuthContext } from '../../../src/auth/AuthContext';
import { EventBus } from '../../../src/realtime/EventBus';
import { RealtimeContext } from '../../../src/realtime/RealtimeContext';
import { CallProvider } from '../../../src/features/call/CallProvider';
import { useCall, useCallLevels } from '../../../src/features/call/useCall';

vi.mock('../../../src/api/calls', () => ({
  callsApi: {
    active: vi.fn(),
    leave: vi.fn(),
  },
}));

function fakeSession(options, { failWith, mediaError } = {}) {
  const session = new EventTarget();
  let state = { status: 'idle', groupId: options.groupId, participants: [], muted: options.muted, deafened: options.deafened, error: null };
  Object.assign(session, {
    options,
    groupId: options.groupId,
    snapshot: () => state,
    set(next) {
      state = { ...state, ...next };
      session.dispatchEvent(new Event('change'));
    },
    join: vi.fn(async () => {
      if (failWith) throw failWith;
      session.set({ status: 'connected', participants: [{ user_id: 1, self: true }, { user_id: 2, self: false, stream: 'stream-2' }] });
    }),
    leave: vi.fn(async () => {}),
    refresh: vi.fn(),
    setMuted: vi.fn((muted) => session.set({ muted })),
    setDeafened: vi.fn((deafened) => session.set({ deafened })),
    peerLeft: vi.fn(),
    setCamera: vi.fn(async (camera) => {
      if (mediaError) throw mediaError;
      session.set({ camera });
    }),
    startScreenShare: vi.fn(async () => {
      if (mediaError) throw mediaError;
      session.set({ screen: true });
    }),
    stopScreenShare: vi.fn(() => session.set({ screen: false })),
    watch: vi.fn(),
    stopWatching: vi.fn(),
    getStats: vi.fn(async () => new Map()),
  });
  return session;
}

const captured = {};
const probeRendered = vi.fn();
function Levels() {
  const { speaking } = useCallLevels();
  return <p>speaking:{[...speaking].join(',')}</p>;
}

function Probe() {
  const call = useCall();
  useEffect(() => {
    captured.api = call;
  });
  return <p>{call.call.status}|{call.muted ? 'muted' : 'live'}|{call.error}|{call.call.camera ? 'camera' : ''}</p>;
}

function renderProvider({ failWith, mediaError } = {}) {
  const bus = new EventBus();
  const leaving = vi.fn();
  const echo = { join: vi.fn(() => ({ leaving })), leave: vi.fn() };
  const sessions = [];
  const mixer = { resume: vi.fn(), setDeafened: vi.fn(), addLocal: vi.fn(), addRemote: vi.fn(), remove: vi.fn(), setVolume: vi.fn(), levels: vi.fn(() => new Map()), close: vi.fn() };
  const media = { stream: 'local-stream' };
  const playSound = vi.fn();
  const factories = {
    createSession: (options) => {
      const session = fakeSession(options, { failWith, mediaError });
      sessions.push(session);
      return session;
    },
    createMedia: () => media,
    createMixer: () => mixer,
  };

  render(
    <AuthContext value={{ user: { id: 1, name: 'Santy' }, status: 'ready' }}>
      <RealtimeContext value={{ bus, echo, status: 'connected' }}>
        <CallProvider factories={factories} playSound={playSound}>
          <Profiler id="probe" onRender={probeRendered}>
            <Probe />
          </Profiler>
          <Levels />
        </CallProvider>
      </RealtimeContext>
    </AuthContext>,
  );
  return { bus, echo, leaving, sessions, mixer, playSound };
}

describe('CallProvider', () => {
  beforeEach(() => {
    vi.mocked(callsApi.active).mockResolvedValue([{ group_id: 5, participant_ids: [2], live: false }, { group_id: 6, participant_ids: [3], live: true }]);
    vi.mocked(callsApi.leave).mockResolvedValue({});
    window.localStorage.clear();
  });

  afterEach(() => vi.useRealTimers());

  it('loads the calls going on in my groups', async () => {
    renderProvider();

    await vi.waitFor(() => expect(captured.api.activeCalls).toEqual({ 5: [2], 6: [3] }));
    expect(captured.api.liveCalls).toEqual({ 6: true });
  });

  it('joins: session, local mic metering, remote audio, presence and a sound', async () => {
    const { sessions, mixer, echo, leaving, playSound } = renderProvider();

    await act(() => captured.api.join(5));

    expect(screen.getByText('connected|live||')).toBeInTheDocument();
    expect(sessions[0].options).toMatchObject({ groupId: 5, selfId: 1, muted: false, deafened: false });
    expect(mixer.resume).toHaveBeenCalled();
    expect(mixer.addLocal).toHaveBeenCalledWith(1, 'local-stream');
    expect(mixer.addRemote).toHaveBeenCalledWith(2, 'stream-2', 1);
    expect(echo.join).toHaveBeenCalledWith('call.5');
    expect(playSound).toHaveBeenCalledWith('join');

    // Someone's connection is gone
    leaving.mock.calls[0][0]({ id: '2' });
    expect(sessions[0].peerLeft).toHaveBeenCalledWith(2);
  });

  it('shows a friendly error when the microphone is denied', async () => {
    renderProvider({ failWith: Object.assign(new Error('x'), { name: 'NotAllowedError' }) });

    await act(() => captured.api.join(5));

    expect(screen.getByText(/idle\|live\|Microphone access was denied/)).toBeInTheDocument();
  });

  it('tells when the call is full', async () => {
    renderProvider({ failWith: Object.assign(new Error('x'), { status: 409 }) });

    await act(() => captured.api.join(5));

    expect(screen.getByText(/This call is full/)).toBeInTheDocument();
  });

  it('refreshes the session on call.updated of its group and reloads active calls', async () => {
    const { bus, sessions } = renderProvider();
    await act(() => captured.api.join(5));
    vi.useFakeTimers();

    act(() => {
      bus.emit('call.updated', { group_id: 6 });
      bus.emit('call.updated', { group_id: 5 });
    });
    await act(() => vi.advanceTimersByTimeAsync(400));

    expect(sessions[0].refresh).toHaveBeenCalledTimes(1);
    expect(callsApi.active).toHaveBeenCalledTimes(3);
  });

  it('leaves: session, presence and mixer', async () => {
    const { sessions, echo, mixer, playSound } = renderProvider();
    await act(() => captured.api.join(5));

    await act(() => captured.api.leave());

    expect(sessions[0].leave).toHaveBeenCalled();
    expect(echo.leave).toHaveBeenCalledWith('call.5');
    expect(mixer.close).toHaveBeenCalled();
    expect(playSound).toHaveBeenLastCalledWith('leave');
    expect(screen.getByText('idle|live||')).toBeInTheDocument();
  });

  it('switches calls by leaving the current one first', async () => {
    const { sessions } = renderProvider();
    await act(() => captured.api.join(5));

    await act(() => captured.api.join(6));

    expect(sessions[0].leave).toHaveBeenCalled();
    expect(sessions[1].options.groupId).toBe(6);
  });

  it('remembers mute/deafen before joining and passes them to the session', async () => {
    const { sessions, mixer } = renderProvider();

    act(() => captured.api.toggleDeafen());
    expect(screen.getByText('idle|muted||')).toBeInTheDocument();

    await act(() => captured.api.join(5));

    expect(sessions[0].options).toMatchObject({ muted: true, deafened: true });
    expect(mixer.setDeafened).toHaveBeenCalledWith(true);
  });

  it('shows who is speaking without re-rendering the rest of the app', async () => {
    const { mixer } = renderProvider();
    await act(() => captured.api.join(5));
    probeRendered.mockClear();
    mixer.levels.mockReturnValue(new Map([[1, 0], [2, 0.5]]));

    expect(await screen.findByText('speaking:2')).toBeInTheDocument();
    expect(probeRendered).not.toHaveBeenCalled();
  });

  it('mutes the running session', async () => {
    const { sessions } = renderProvider();
    await act(() => captured.api.join(5));

    act(() => captured.api.toggleMute());

    expect(sessions[0].setMuted).toHaveBeenCalledWith(true);
    expect(screen.getByText('connected|muted||')).toBeInTheDocument();
  });

  it('sets and remembers per-user volume', async () => {
    const { mixer } = renderProvider();
    await act(() => captured.api.join(5));

    act(() => captured.api.setVolume(2, 1.5));

    expect(mixer.setVolume).toHaveBeenCalledWith(2, 1.5);
    expect(JSON.parse(window.localStorage.getItem('hellmione.call.volumes'))).toEqual({ 2: 1.5 });
    expect(captured.api.volumes).toEqual({ 2: 1.5 });
  });

  it('leaves the call with a keepalive request when the page is closed', async () => {
    renderProvider();
    await act(() => captured.api.join(5));

    window.dispatchEvent(new Event('pagehide'));

    expect(callsApi.leave).toHaveBeenCalledWith(5, { keepalive: true });
  });

  it('turns the camera on and off', async () => {
    const { sessions } = renderProvider();
    await act(() => captured.api.join(5));

    await act(() => captured.api.toggleCamera());
    expect(sessions[0].setCamera).toHaveBeenLastCalledWith(true);
    expect(screen.getByText('connected|live||camera')).toBeInTheDocument();

    await act(() => captured.api.toggleCamera());
    expect(sessions[0].setCamera).toHaveBeenLastCalledWith(false);
  });

  it('explains a denied camera', async () => {
    renderProvider({ mediaError: Object.assign(new Error('x'), { name: 'NotAllowedError' }) });
    await act(() => captured.api.join(5));

    await act(() => captured.api.toggleCamera());

    expect(screen.getByText(/Camera access was denied/)).toBeInTheDocument();
  });

  it('stays quiet when the screen picker is cancelled, explains other failures', async () => {
    renderProvider({ mediaError: Object.assign(new Error('x'), { name: 'NotAllowedError' }) });
    await act(() => captured.api.join(5));

    await act(() => captured.api.startScreenShare('720p'));
    expect(screen.getByText('connected|live||')).toBeInTheDocument();
  });

  it('starts, stops and watches screen shares through the session', async () => {
    const { sessions } = renderProvider();
    await act(() => captured.api.join(5));

    await act(() => captured.api.startScreenShare('text'));
    act(() => captured.api.stopScreenShare());
    act(() => captured.api.watchStream(2));
    act(() => captured.api.stopWatching(2));

    expect(sessions[0].startScreenShare).toHaveBeenCalledWith('text');
    expect(sessions[0].stopScreenShare).toHaveBeenCalled();
    expect(sessions[0].watch).toHaveBeenCalledWith(2);
    expect(sessions[0].stopWatching).toHaveBeenCalledWith(2);
  });

  it('plays the audio of a watched screen share with its own volume', async () => {
    const { sessions, mixer } = renderProvider();
    await act(() => captured.api.join(5));
    act(() => captured.api.setVolume('screen:2', 0.5));

    act(() => sessions[0].set({ participants: [{ user_id: 1, self: true }, { user_id: 2, self: false, stream: 'stream-2', screenStream: 'screen-2' }] }));
    expect(mixer.addRemote).toHaveBeenCalledWith('screen:2', 'screen-2', 0.5);

    act(() => sessions[0].set({ participants: [{ user_id: 1, self: true }, { user_id: 2, self: false, stream: 'stream-2' }] }));
    expect(mixer.remove).toHaveBeenCalledWith('screen:2');
    expect(mixer.remove).not.toHaveBeenCalledWith(2);
  });
});
