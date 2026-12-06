import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchGroups } from '../../../src/api/chat';
import { EventBus } from '../../../src/realtime/EventBus';
import { RealtimeContext } from '../../../src/realtime/RealtimeContext';
import { GroupsProvider } from '../../../src/features/chat/GroupsProvider';
import { useGroups } from '../../../src/features/chat/useGroups';

vi.mock('../../../src/api/chat');

const captured = {};
function Probe() {
  const groups = useGroups();
  useEffect(() => {
    captured.api = groups;
  });
  return <p>{groups.status}: {groups.groups.map((group) => `${group.id}:${group.unread_count}`).join(',')}</p>;
}

function renderProvider() {
  const bus = new EventBus();
  render(
    <RealtimeContext value={{ bus, echo: null, status: 'connected' }}>
      <GroupsProvider>
        <Probe />
      </GroupsProvider>
    </RealtimeContext>,
  );
  return bus;
}

describe('GroupsProvider', () => {
  beforeEach(() => {
    vi.mocked(fetchGroups).mockResolvedValue([{ id: 1, unread_count: 2, unread_mentions_count: 0 }]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('loads the groups', async () => {
    renderProvider();

    expect(await screen.findByText('ready: 1:2')).toBeInTheDocument();
  });

  it('reloads once after a burst of realtime events', async () => {
    const bus = renderProvider();
    await screen.findByText('ready: 1:2');
    vi.useFakeTimers();
    vi.mocked(fetchGroups).mockResolvedValue([{ id: 1, unread_count: 5, unread_mentions_count: 0 }]);

    act(() => {
      bus.emit('message.new', { id: 1 });
      bus.emit('message.new', { id: 2 });
      bus.emit('message.deleted', { id: 1 });
    });
    await act(() => vi.advanceTimersByTimeAsync(400));

    expect(fetchGroups).toHaveBeenCalledTimes(2);
    expect(screen.getByText('ready: 1:5')).toBeInTheDocument();
  });

  it('clears the unread badge of an opened group right away', async () => {
    renderProvider();
    await screen.findByText('ready: 1:2');

    act(() => captured.api.markReadLocally('1'));

    expect(screen.getByText('ready: 1:0')).toBeInTheDocument();
  });

  it('reports an error when the first load fails', async () => {
    vi.mocked(fetchGroups).mockRejectedValue(new Error('offline'));
    renderProvider();

    expect(await screen.findByText('error:')).toBeInTheDocument();
  });
});
