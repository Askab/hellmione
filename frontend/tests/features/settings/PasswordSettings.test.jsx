import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { changePassword } from '../../../src/api/profile';
import { ApiError } from '../../../src/api/client';
import { renderWithProviders } from '../../support/renderWithProviders';
import PasswordSettings from '../../../src/features/settings/PasswordSettings';

vi.mock('../../../src/api/profile');

async function fill(current, password, confirmation = password) {
  if (current) await userEvent.type(screen.getByLabelText('Current password'), current);
  if (password) await userEvent.type(screen.getByLabelText('New password'), password);
  if (confirmation) await userEvent.type(screen.getByLabelText('Confirm new password'), confirmation);
}

const submit = () => userEvent.click(screen.getByRole('button', { name: /change password/i }));

describe('PasswordSettings', () => {
  beforeEach(() => {
    vi.mocked(changePassword).mockReset();
  });

  it('changes the password and clears the form', async () => {
    vi.mocked(changePassword).mockResolvedValue({ message: 'Your password has been changed.' });
    renderWithProviders(<PasswordSettings />);

    await fill('Old-passw0rd!', 'New-passw0rd!');
    await submit();

    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: 'Old-passw0rd!',
      password: 'New-passw0rd!',
      passwordConfirmation: 'New-passw0rd!',
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Your password has been changed.');
    expect(screen.getByLabelText('New password')).toHaveValue('');
  });

  it('ticks requirements and shows strength while typing', async () => {
    renderWithProviders(<PasswordSettings />);

    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', '—');

    await userEvent.type(screen.getByLabelText('New password'), 'Abcdefghij1!');

    expect(screen.getByText('At least 8 characters').closest('li')).toHaveClass('is-met');
    expect(screen.getByText(/special character/).closest('li')).toHaveClass('is-met');
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', 'Very strong');
  });

  it('does not submit a password that misses requirements', async () => {
    renderWithProviders(<PasswordSettings />);

    await fill('Old-passw0rd!', 'weakpassword');
    await submit();

    expect(changePassword).not.toHaveBeenCalled();
    expect(screen.getByText(/does not meet the requirements/i)).toBeInTheDocument();
  });

  it('does not submit when the confirmation differs', async () => {
    renderWithProviders(<PasswordSettings />);

    await fill('Old-passw0rd!', 'New-passw0rd!', 'Other-passw0rd!');
    await submit();

    expect(changePassword).not.toHaveBeenCalled();
    expect(screen.getByText(/do not match/i)).toBeInTheDocument();
  });

  it('requires the current password', async () => {
    renderWithProviders(<PasswordSettings />);

    await fill('', 'New-passw0rd!');
    await submit();

    expect(changePassword).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Current password')).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows a wrong current password from the server', async () => {
    vi.mocked(changePassword).mockRejectedValue(
      new ApiError(422, { message: 'Invalid', errors: { current_password: ['The provided password is incorrect.'] } }),
    );
    renderWithProviders(<PasswordSettings />);

    await fill('Wrong-passw0rd!', 'New-passw0rd!');
    await submit();

    expect(await screen.findByText('The provided password is incorrect.')).toBeInTheDocument();
  });

  it('shows a rate limit message on 429', async () => {
    vi.mocked(changePassword).mockRejectedValue(new ApiError(429, null));
    renderWithProviders(<PasswordSettings />);

    await fill('Old-passw0rd!', 'New-passw0rd!');
    await submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(/too many attempts/i);
  });

  it('cancel clears the fields', async () => {
    renderWithProviders(<PasswordSettings />);

    await fill('Old-passw0rd!', 'New-passw0rd!');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByLabelText('Current password')).toHaveValue('');
    expect(screen.getByLabelText('New password')).toHaveValue('');
  });

  it('toggles password visibility', async () => {
    renderWithProviders(<PasswordSettings />);

    const input = screen.getByLabelText('Current password');
    expect(input).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Show current password' }));
    expect(input).toHaveAttribute('type', 'text');
  });
});
