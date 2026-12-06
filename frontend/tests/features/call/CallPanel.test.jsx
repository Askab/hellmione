import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../support/renderWithProviders';
import CallButton from '../../../src/features/call/CallButton';
import CallPanel from '../../../src/features/call/CallPanel';
import VoiceStatus from '../../../src/features/call/VoiceStatus';

const MEMBERS = [
  { id: 1, name: 'Santy', html_name: 'Santy', avatar_url: null },
  { id: 2, name: 'Leon', html_name: 'Leon', avatar_url: null },
];

const inCall = (overrides = {}) => ({
  call: {
    status: 'connected',
    groupId: 5,
    muted: false,
    deafened: false,
    participants: [
      { user_id: 1, self: true, muted: false, deafened: false, connectionState: 'connected' },
      { user_id: 2, self: false, muted: true, deafened: true, connectionState: 'connected' },
    ],
  },
  ...overrides,
});

describe('CallPanel', () => {
  it('is hidden without a call in the group', () => {
    renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />);
    expect(screen.queryByRole('region', { name: 'Voice call' })).not.toBeInTheDocument();
  });

  it('shows who is in an ongoing call with a join button', async () => {
    const { call } = renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call: { activeCalls: { 5: [2] } } });

    const panel = screen.getByRole('region', { name: 'Voice call' });
    expect(within(panel).getByText('Leon')).toBeInTheDocument();

    await userEvent.click(within(panel).getByRole('button', { name: /join call/i }));
    expect(call.join).toHaveBeenCalledWith(5);
  });

  it('shows participants with speaking ring and muted/deafened badges', () => {
    renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call: inCall({ speaking: new Set([1]) }) });

    const santy = screen.getByText('Santy').closest('li');
    const leon = screen.getByText('Leon').closest('li');
    expect(santy).toHaveClass('is-speaking');
    expect(within(santy).getByText('(speaking)')).toBeInTheDocument();
    expect(within(leon).getByRole('img', { name: 'Muted' })).toBeInTheDocument();
    expect(within(leon).getByRole('img', { name: 'Deafened' })).toBeInTheDocument();
  });

  it('marks peers that are still connecting', () => {
    const call = inCall();
    call.call.participants[1].connectionState = 'connecting';
    renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call });

    expect(screen.getByText('Leon').closest('li')).toHaveClass('is-connecting');
  });

  it('has mute, deafen and leave controls', async () => {
    const { call } = renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call: inCall({ muted: true }) });

    expect(screen.getByRole('button', { name: 'Unmute' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Unmute' }));
    await userEvent.click(screen.getByRole('button', { name: 'Deafen' }));
    await userEvent.click(screen.getByRole('button', { name: 'Leave call' }));

    expect(call.toggleMute).toHaveBeenCalled();
    expect(call.toggleDeafen).toHaveBeenCalled();
    expect(call.leave).toHaveBeenCalled();
  });

  it('sets the volume of another participant (button or right click)', async () => {
    const { call } = renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call: inCall({ volumes: { 2: 0.5 } }) });

    expect(within(screen.getByText('Santy').closest('li')).queryByRole('button', { name: /volume/i })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Volume of Leon' }));
    const slider = screen.getByRole('slider', { name: /^Volume of Leon/ });
    expect(slider).toHaveValue('50');

    fireEvent.change(slider, { target: { value: '150' } });
    expect(call.setVolume).toHaveBeenCalledWith(2, 1.5);

    fireEvent.contextMenu(screen.getByText('Leon').closest('li'));
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });
});

const stream = (audio = false) => ({ id: 's', getAudioTracks: () => (audio ? [{}] : []), getTracks: () => [] });

describe('CallPanel video', () => {
  it("shows a participant's camera instead of the avatar, my own mirrored", () => {
    const call = inCall();
    call.call.participants[0] = { ...call.call.participants[0], camera: true, cameraStream: stream() };
    call.call.participants[1] = { ...call.call.participants[1], camera: true, cameraStream: stream() };
    renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call });

    expect(screen.getByLabelText('Your camera')).toHaveClass('is-mirrored');
    expect(screen.getByLabelText('Camera of Leon')).not.toHaveClass('is-mirrored');
  });

  it('makes a clicked video big and small again', async () => {
    const call = inCall();
    call.call.participants[1] = { ...call.call.participants[1], camera: true, cameraStream: stream() };
    renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call });

    await userEvent.click(screen.getByLabelText('Camera of Leon'));
    expect(screen.getByText('Leon').closest('li')).toHaveClass('is-focused');

    await userEvent.click(screen.getByLabelText('Camera of Leon'));
    expect(screen.getByText('Leon').closest('li')).not.toHaveClass('is-focused');
  });

  it('turns the camera on and off', async () => {
    const { call } = renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call: inCall() });

    await userEvent.click(screen.getByRole('button', { name: 'Turn on camera' }));

    expect(call.toggleCamera).toHaveBeenCalled();
  });

  it('shares the screen in the chosen quality', async () => {
    const { call } = renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call: inCall() });

    await userEvent.click(screen.getByRole('button', { name: 'Share your screen' }));
    const menu = screen.getByRole('menu', { name: 'Share your screen' });
    await userEvent.click(within(menu).getByRole('menuitem', { name: /1080p, 30 fps/ }));

    expect(call.startScreenShare).toHaveBeenCalledWith('1080p');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes the quality menu with Escape', async () => {
    renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call: inCall() });

    await userEvent.click(screen.getByRole('button', { name: 'Share your screen' }));
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('has no screen share button where the browser cannot share (phones)', () => {
    renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call: inCall({ canShareScreen: false }) });

    expect(screen.queryByRole('button', { name: 'Share your screen' })).not.toBeInTheDocument();
  });

  it('shows my own share with a preview and a stop button', async () => {
    const call = inCall();
    call.call.screen = true;
    call.call.participants[0] = { ...call.call.participants[0], screen: true, screenStream: stream() };
    const { call: api } = renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call });

    expect(screen.getByLabelText('Preview of your screen')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Stop sharing your screen' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: /^stop sharing$/i }));
    expect(api.stopScreenShare).toHaveBeenCalled();
  });

  it("offers to watch someone's stream", async () => {
    const call = inCall();
    call.call.participants[1] = { ...call.call.participants[1], screen: true, screenStream: null, watching: false };
    const { call: api } = renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call });

    const streams = screen.getByRole('list', { name: 'Screen shares' });
    expect(within(streams).getByText('Live')).toBeInTheDocument();
    await userEvent.click(within(streams).getByRole('button', { name: 'Watch Stream' }));

    expect(api.watchStream).toHaveBeenCalledWith(2);
  });

  it('shows "connecting" until the watched stream arrives', () => {
    const call = inCall();
    call.call.participants[1] = { ...call.call.participants[1], screen: true, screenStream: null, watching: true };
    renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call });

    expect(screen.getByText('Connecting to the stream…')).toBeInTheDocument();
  });

  it('plays a watched stream with its own volume, full screen and stop', async () => {
    const call = inCall({ volumes: { 'screen:2': 0.8 } });
    call.call.participants[1] = { ...call.call.participants[1], screen: true, screenStream: stream(true), watching: true };
    const { call: api } = renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call });

    expect(screen.getByLabelText('Screen of Leon', { selector: 'video' })).toBeInTheDocument();
    const volume = screen.getByRole('slider', { name: 'Stream volume of Leon' });
    expect(volume).toHaveValue('80');
    fireEvent.change(volume, { target: { value: '120' } });
    expect(api.setVolume).toHaveBeenCalledWith('screen:2', 1.2);

    expect(screen.getByRole('button', { name: 'Full screen' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Stop watching' }));
    expect(api.stopWatching).toHaveBeenCalledWith(2);
  });

  it('has no stream volume for a share without sound', () => {
    const call = inCall();
    call.call.participants[1] = { ...call.call.participants[1], screen: true, screenStream: stream(false), watching: true };
    renderWithProviders(<CallPanel groupId={5} members={MEMBERS} />, { call });

    expect(screen.queryByRole('slider', { name: /stream volume/i })).not.toBeInTheDocument();
  });
});

describe('CallButton', () => {
  it('starts a call, joins an ongoing one, or leaves', async () => {
    const { call, unmount } = renderWithProviders(<CallButton groupId={5} />);
    await userEvent.click(screen.getByRole('button', { name: 'Start call' }));
    expect(call.join).toHaveBeenCalledWith(5);
    unmount();

    renderWithProviders(<CallButton groupId={5} />, { call: { activeCalls: { 5: [2] } } });
    expect(screen.getByRole('button', { name: 'Join call' })).toBeInTheDocument();
  });

  it('leaves when in this call', async () => {
    const { call } = renderWithProviders(<CallButton groupId={5} />, { call: inCall() });

    await userEvent.click(screen.getByRole('button', { name: 'Leave call' }));

    expect(call.leave).toHaveBeenCalled();
  });
});

describe('VoiceStatus', () => {
  const groups = { groups: [{ id: 5, name: 'Storage', name_html: 'Storage' }] };

  it('is hidden without a call', () => {
    renderWithProviders(<VoiceStatus />, { groups });
    expect(screen.queryByRole('region', { name: 'Voice connection' })).not.toBeInTheDocument();
  });

  it('shows the connection, quality and group, and disconnects', async () => {
    const { call } = renderWithProviders(<VoiceStatus />, { groups, call: inCall({ quality: 'mid' }) });

    const status = screen.getByRole('region', { name: 'Voice connection' });
    expect(status).toHaveClass('voice-status--mid');
    expect(within(status).getByText('Voice Connected')).toBeInTheDocument();
    expect(within(status).getByRole('link', { name: 'Storage' })).toHaveAttribute('href', '/groups/5');

    await userEvent.click(within(status).getByRole('button', { name: 'Disconnect' }));
    expect(call.leave).toHaveBeenCalled();
  });

  it('marks my camera and my live stream', () => {
    renderWithProviders(<VoiceStatus />, { groups, call: { call: { ...inCall().call, camera: true, screen: true } } });

    const status = screen.getByRole('region', { name: 'Voice connection' });
    expect(within(status).getByRole('img', { name: 'Camera on' })).toBeInTheDocument();
    expect(within(status).getByText('Live')).toBeInTheDocument();
  });

  it('shows "Connecting…" while joining', () => {
    renderWithProviders(<VoiceStatus />, { groups, call: { call: { ...inCall().call, status: 'joining' } } });
    expect(screen.getByText('Connecting…')).toBeInTheDocument();
  });
});
