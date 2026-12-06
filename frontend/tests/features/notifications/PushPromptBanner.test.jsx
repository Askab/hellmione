import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PushPromptBanner from '../../../src/features/notifications/PushPromptBanner';

const push = (overrides = {}) => ({ status: 'ready', permission: 'default', subscribed: false, busy: false, enable: vi.fn(), ...overrides });
const banner = () => screen.queryByRole('region', { name: 'Desktop notifications' });

describe('PushPromptBanner', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('offers notifications and enables them', async () => {
    const state = push();
    render(<PushPromptBanner usePush={() => state} />);

    await userEvent.click(screen.getByRole('button', { name: 'Enable notifications' }));
    expect(state.enable).toHaveBeenCalled();
  });

  it('can be dismissed for good', async () => {
    const { unmount } = render(<PushPromptBanner usePush={() => push()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(banner()).not.toBeInTheDocument();
    unmount();

    render(<PushPromptBanner usePush={() => push()} />);
    expect(banner()).not.toBeInTheDocument();
  });

  it.each([
    ['already subscribed', { subscribed: true }],
    ['blocked', { permission: 'denied' }],
    ['still loading', { status: 'loading' }],
    ['unsupported', { status: 'unsupported' }],
    ['not set up on the server', { status: 'unavailable' }],
  ])('is hidden when %s', (_, overrides) => {
    render(<PushPromptBanner usePush={() => push(overrides)} />);
    expect(banner()).not.toBeInTheDocument();
  });
});
