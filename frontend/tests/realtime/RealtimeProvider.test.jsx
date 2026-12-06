import { render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../src/api/client';
import { AuthContext } from '../../src/auth/AuthContext';
import { RealtimeProvider } from '../../src/realtime/RealtimeProvider';
import { useRealtime, useRealtimeEvent } from '../../src/realtime/useRealtimeEvent';

vi.mock('../../src/api/client', () => ({ api: { get: vi.fn() } }));

function fakeEcho() {
  const listeners = {};
  const channel = { listen: vi.fn((event, handler) => { listeners[event] = handler; return channel; }) };
  return {
    private: vi.fn(() => channel),
    disconnect: vi.fn(),
    fire: (payload) => listeners['.websocket.user.event'](payload),
  };
}

function Probe() {
  const { status } = useRealtime();
  const [last, setLast] = useState('none');
  useRealtimeEvent('message.new', (data) => setLast(`message ${data.id}`));
  return <p>{status}: {last}</p>;
}

function renderProvider(connect, user = { id: 3 }) {
  return render(
    <AuthContext value={{ user, status: 'ready' }}>
      <RealtimeProvider connect={connect}>
        <Probe />
      </RealtimeProvider>
    </AuthContext>,
  );
}

describe('RealtimeProvider', () => {
  beforeEach(() => {
    vi.mocked(api.get).mockResolvedValue({ key: 'k', cluster: 'eu', auth_endpoint: '/broadcasting/auth' });
  });

  it('subscribes to the user channel and dispatches events by type', async () => {
    const echo = fakeEcho();
    renderProvider(() => echo);

    await screen.findByText('connected: none');
    expect(echo.private).toHaveBeenCalledWith('websocket.user.3');

    echo.fire({ error: false, data: { type: 'message.new', data: { id: 42 } } });

    expect(await screen.findByText('connected: message 42')).toBeInTheDocument();
  });

  it('ignores malformed payloads', async () => {
    const echo = fakeEcho();
    renderProvider(() => echo);
    await screen.findByText('connected: none');

    echo.fire(null);
    echo.fire({ data: {} });

    expect(screen.getByText('connected: none')).toBeInTheDocument();
  });

  it('disconnects on unmount', async () => {
    const echo = fakeEcho();
    const { unmount } = renderProvider(() => echo);
    await screen.findByText('connected: none');

    unmount();

    expect(echo.disconnect).toHaveBeenCalled();
  });

  it('stays usable without a websocket server', async () => {
    vi.mocked(api.get).mockResolvedValue({ key: null });
    const connect = vi.fn();
    renderProvider(connect);

    expect(await screen.findByText('unavailable: none')).toBeInTheDocument();
    expect(connect).not.toHaveBeenCalled();
  });

  it('does not connect without a user', async () => {
    const connect = vi.fn();
    renderProvider(connect, null);

    await waitFor(() => expect(api.get).not.toHaveBeenCalled());
    expect(connect).not.toHaveBeenCalled();
  });
});
