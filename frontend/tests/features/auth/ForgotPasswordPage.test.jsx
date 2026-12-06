import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { forgotPassword } from '../../../src/api/auth';
import { ApiError } from '../../../src/api/client';
import { renderWithRouter } from '../../support/renderWithRouter';
import ForgotPasswordPage from '../../../src/features/auth/ForgotPasswordPage';

vi.mock('../../../src/api/auth');

function renderPage() {
  return renderWithRouter(<ForgotPasswordPage />, { path: '/forgot-password' });
}

describe('ForgotPasswordPage', () => {
  beforeEach(() => {
    vi.mocked(forgotPassword).mockReset();
  });

  it('sends the reset link and shows the server message', async () => {
    vi.mocked(forgotPassword).mockResolvedValue({ message: 'Link sent if account exists.' });
    renderPage();

    await userEvent.type(screen.getByLabelText('Email address'), 'john@example.com');
    await userEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(forgotPassword).toHaveBeenCalledWith('john@example.com');
    expect(await screen.findByRole('status')).toHaveTextContent('Link sent if account exists.');
    expect(screen.queryByLabelText('Email address')).not.toBeInTheDocument();
  });

  it('shows the validation error next to the email field', async () => {
    vi.mocked(forgotPassword).mockRejectedValue(
      new ApiError(422, { message: 'Invalid', errors: { email: ['The email must be valid.'] } }),
    );
    renderPage();

    await userEvent.type(screen.getByLabelText('Email address'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(await screen.findByText('The email must be valid.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows a rate limit message on 429', async () => {
    vi.mocked(forgotPassword).mockRejectedValue(new ApiError(429, null));
    renderPage();

    await userEvent.type(screen.getByLabelText('Email address'), 'john@example.com');
    await userEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/too many attempts/i);
  });

  it('shows a generic error when the request fails', async () => {
    vi.mocked(forgotPassword).mockRejectedValue(new ApiError(500, null));
    renderPage();

    await userEvent.type(screen.getByLabelText('Email address'), 'john@example.com');
    await userEvent.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i);
  });

  it('links back to the login page', async () => {
    renderPage();

    await userEvent.click(screen.getByRole('link', { name: /back to login/i }));

    expect(screen.getByText('route:/login')).toBeInTheDocument();
  });
});
