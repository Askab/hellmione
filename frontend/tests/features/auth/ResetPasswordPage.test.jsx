import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetPassword } from '../../../src/api/auth';
import { ApiError } from '../../../src/api/client';
import { renderWithRouter } from '../../support/renderWithRouter';
import ResetPasswordPage from '../../../src/features/auth/ResetPasswordPage';

vi.mock('../../../src/api/auth');

function renderPage(url = '/reset-password?token=tok123&email=john%2Btest%40example.com') {
  return renderWithRouter(<ResetPasswordPage />, { path: '/reset-password', url });
}

async function fillPasswords(password = 'new-password', confirmation = password) {
  await userEvent.type(screen.getByLabelText('New password'), password);
  await userEvent.type(screen.getByLabelText('Confirm new password'), confirmation);
}

describe('ResetPasswordPage', () => {
  beforeEach(() => {
    vi.mocked(resetPassword).mockReset();
  });

  it('prefills the email from the link', () => {
    renderPage();

    expect(screen.getByLabelText('Email address')).toHaveValue('john+test@example.com');
  });

  it('submits token, email and passwords, then shows success', async () => {
    vi.mocked(resetPassword).mockResolvedValue({ message: 'Your password has been reset.' });
    renderPage();

    await fillPasswords();
    await userEvent.click(screen.getByRole('button', { name: /reset password/i }));

    expect(resetPassword).toHaveBeenCalledWith({
      token: 'tok123',
      email: 'john+test@example.com',
      password: 'new-password',
      passwordConfirmation: 'new-password',
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Your password has been reset.');
    expect(screen.getByRole('link', { name: /go to login/i })).toHaveAttribute('href', '/login');
  });

  it('shows field errors from the server', async () => {
    vi.mocked(resetPassword).mockRejectedValue(
      new ApiError(422, {
        message: 'Invalid',
        errors: { password: ['The password field confirmation does not match.'] },
      }),
    );
    renderPage();

    await fillPasswords('new-password', 'different');
    await userEvent.click(screen.getByRole('button', { name: /reset password/i }));

    expect(
      await screen.findByText('The password field confirmation does not match.'),
    ).toBeInTheDocument();
  });

  it('shows the invalid token error on the email field', async () => {
    vi.mocked(resetPassword).mockRejectedValue(
      new ApiError(422, {
        message: 'Invalid',
        errors: { email: ['This password reset token is invalid.'] },
      }),
    );
    renderPage();

    await fillPasswords();
    await userEvent.click(screen.getByRole('button', { name: /reset password/i }));

    expect(await screen.findByText('This password reset token is invalid.')).toBeInTheDocument();
  });

  it('shows an invalid link message when the token is missing', () => {
    renderPage('/reset-password?email=john%40example.com');

    expect(screen.getByRole('heading', { name: /invalid reset link/i })).toBeInTheDocument();
    expect(screen.queryByLabelText('New password')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /request a new link/i })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
  });

  it('works when the email is missing from the link', () => {
    renderPage('/reset-password?token=tok123');

    expect(screen.getByLabelText('Email address')).toHaveValue('');
  });
});
