import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAuthConfig } from '../../../src/api/auth';
import { ApiError } from '../../../src/api/client';
import { AuthContext } from '../../../src/auth/AuthContext';
import { renderWithRouter } from '../../support/renderWithRouter';
import LoginPage from '../../../src/features/auth/LoginPage';

vi.mock('../../../src/api/auth');

function renderPage(login = vi.fn().mockResolvedValue({})) {
  renderWithRouter(
    <AuthContext value={{ user: null, status: 'ready', login, logout: vi.fn() }}>
      <LoginPage />
    </AuthContext>,
    { path: '/login' },
  );
  return { login };
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.mocked(fetchAuthConfig).mockResolvedValue({ registration_enabled: true });
  });

  it('logs in with the entered credentials', async () => {
    const { login } = renderPage();

    await userEvent.type(screen.getByLabelText('Email address'), 'john@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret');
    await userEvent.click(screen.getByRole('checkbox', { name: /remember me/i }));
    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    expect(login).toHaveBeenCalledWith('john@example.com', 'secret', true);
  });

  it('shows the validation error from the server', async () => {
    renderPage(
      vi.fn().mockRejectedValue(
        new ApiError(422, { message: 'Failed', errors: { email: ['These credentials do not match.'] } }),
      ),
    );

    await userEvent.type(screen.getByLabelText('Email address'), 'john@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /^login$/i }));

    expect(await screen.findByText('These credentials do not match.')).toBeInTheDocument();
  });

  it('navigates to the forgot password page', async () => {
    renderPage();

    await userEvent.click(screen.getByRole('link', { name: /forgot password/i }));

    expect(screen.getByText('route:/forgot-password')).toBeInTheDocument();
  });

  it('shows the register link when registration is enabled', async () => {
    renderPage();

    expect(await screen.findByRole('link', { name: /register/i })).toHaveAttribute(
      'href',
      '/register',
    );
  });

  it('hides the register link when registration is disabled', async () => {
    vi.mocked(fetchAuthConfig).mockResolvedValue({ registration_enabled: false });
    renderPage();

    await vi.waitFor(() => expect(fetchAuthConfig).toHaveBeenCalled());
    expect(screen.queryByRole('link', { name: /register/i })).not.toBeInTheDocument();
  });
});
