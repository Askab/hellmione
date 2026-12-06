import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import NotificationSettings from '../../../src/features/notifications/NotificationSettings';

const push = (overrides = {}) => ({
  status: 'ready',
  permission: 'default',
  subscribed: false,
  busy: false,
  error: '',
  enable: vi.fn(),
  disable: vi.fn(),
  ...overrides,
});

const renderWith = (state) => render(<NotificationSettings usePush={() => state} />);

describe('NotificationSettings', () => {
  it('turns notifications on and off', async () => {
    const off = push();
    const { unmount } = renderWith(off);
    await userEvent.click(screen.getByRole('switch', { name: /desktop notifications on this device/i }));
    expect(off.enable).toHaveBeenCalled();
    unmount();

    const on = push({ subscribed: true });
    renderWith(on);
    expect(screen.getByRole('switch')).toBeChecked();
    await userEvent.click(screen.getByRole('switch'));
    expect(on.disable).toHaveBeenCalled();
  });

  it('explains blocked notifications and disables the switch', () => {
    renderWith(push({ permission: 'denied', error: 'Notifications are blocked for this site in your browser.' }));

    expect(screen.getByRole('switch')).toBeDisabled();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent(/allow them in your browser/i);
  });

  it('shows errors', () => {
    renderWith(push({ error: 'Could not change the notifications. Please try again.' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/try again/);
  });

  it.each([
    ['loading', /checking this device/i],
    ['unsupported', /this browser can't show/i],
    ['unavailable', /not set up on the server/i],
  ])('explains the %s state without a switch', (status, text) => {
    renderWith(push({ status }));
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
  });

  it('lists the rules', () => {
    renderWith(push());
    expect(screen.getByText(/only when you are mentioned/i)).toBeInTheDocument();
    expect(screen.getByText('Busy')).toBeInTheDocument();
  });
});
