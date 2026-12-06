import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchEmojis } from '../../../src/api/emojis';
import { fetchBorders } from '../../../src/api/profile';
import { renderWithProviders } from '../../support/renderWithProviders';
import SettingsModal from '../../../src/features/settings/SettingsModal';

vi.mock('../../../src/api/profile');
vi.mock('../../../src/api/emojis');

function renderModal(page = 'profile', options = {}) {
  return renderWithProviders(<SettingsModal />, { path: '/settings/:page', url: `/settings/${page}`, ...options });
}

describe('SettingsModal', () => {
  beforeEach(() => {
    vi.mocked(fetchBorders).mockResolvedValue([]);
    vi.mocked(fetchEmojis).mockResolvedValue([]);
  });

  it('is a labelled modal dialog', () => {
    renderModal();

    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveFocus();
  });

  it.each([
    ['profile', 'Profile'],
    ['password', 'Password'],
    ['style', 'Style'],
    ['emoticons', 'Emoticons'],
    ['notifications', 'Notifications'],
  ])('shows the %s page and marks it in the navigation', async (page, title) => {
    renderModal(page);

    expect(await screen.findByRole('heading', { name: title, level: 3 })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: title })).toHaveAttribute('aria-current', 'page');
  });

  it('switches pages from the navigation', async () => {
    renderModal('profile');

    await userEvent.click(screen.getByRole('link', { name: 'Password' }));

    expect(screen.getByRole('heading', { name: 'Password', level: 3 })).toBeInTheDocument();
  });

  it('closes with the close button', async () => {
    renderModal();

    await userEvent.click(screen.getByRole('button', { name: 'Close settings' }));

    expect(screen.getByText('route:/')).toBeInTheDocument();
  });

  it('closes with Escape', async () => {
    renderModal();

    await userEvent.keyboard('{Escape}');

    expect(screen.getByText('route:/')).toBeInTheDocument();
  });

  it('logs out from the navigation', async () => {
    const { auth } = renderModal();

    await userEvent.click(screen.getByRole('button', { name: 'Logout' }));

    expect(auth.logout).toHaveBeenCalled();
  });

  it('redirects an unknown page to the profile page', async () => {
    renderModal('unknown');

    expect(await screen.findByRole('heading', { name: 'Profile', level: 3 })).toBeInTheDocument();
  });
});
