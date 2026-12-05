import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders, testProfile } from '../../test/renderWithProviders';
import AppShell from './AppShell';

describe('AppShell', () => {
  it('shows the user bar with formatted name and title', () => {
    renderWithProviders(<AppShell />);

    const userBar = screen.getByRole('region', { name: /your account/i });
    expect(userBar).toHaveTextContent('Santy');
    expect(userBar).toHaveTextContent('Lowcost Dev');
    expect(userBar.querySelector('b')).toHaveTextContent('Santy');
  });

  it('shows the nameplate behind the name in the user bar and member list', () => {
    renderWithProviders(<AppShell />, {
      profile: { profile: { ...testProfile, nameplate_url: '/api/files/30' } },
    });

    const plates = screen.getAllByTestId('nameplate');
    expect(plates).toHaveLength(2);
    plates.forEach((plate) => {
      expect(plate).toHaveClass('nameplate--has-image');
      expect(plate.style.getPropertyValue('--nameplate-image')).toBe('url("/api/files/30")');
    });
  });

  it('renders no nameplate image when the user has none', () => {
    renderWithProviders(<AppShell />);

    screen.getAllByTestId('nameplate').forEach((plate) => {
      expect(plate).not.toHaveClass('nameplate--has-image');
    });
  });

  it('opens settings from the gear button', async () => {
    renderWithProviders(<AppShell />);

    await userEvent.click(screen.getByRole('link', { name: 'Settings' }));

    expect(screen.getByText('route:/settings/profile')).toBeInTheDocument();
  });

  it('greets the user by name', () => {
    renderWithProviders(<AppShell />);

    expect(screen.getByRole('heading', { name: 'Welcome to Hellmione, Santy!' })).toBeInTheDocument();
  });

  it('renders without a loaded profile', () => {
    renderWithProviders(<AppShell />, { profile: { profile: null } });

    expect(screen.getByRole('heading', { name: 'Welcome to Hellmione!' })).toBeInTheDocument();
  });
});
