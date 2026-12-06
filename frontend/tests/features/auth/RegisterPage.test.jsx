import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAuthConfig, register } from '../../../src/api/auth';
import { ApiError } from '../../../src/api/client';
import { renderWithRouter } from '../../support/renderWithRouter';
import RegisterPage from '../../../src/features/auth/RegisterPage';

vi.mock('../../../src/api/auth');

function renderPage() {
  return renderWithRouter(<RegisterPage />, { path: '/register' });
}

async function fillForm() {
  await userEvent.type(await screen.findByLabelText('Name'), 'John Doe');
  await userEvent.type(screen.getByLabelText('Email address'), 'john@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'secret-password');
  await userEvent.type(screen.getByLabelText('Confirm password'), 'secret-password');
}

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.mocked(register).mockReset();
    vi.mocked(fetchAuthConfig).mockResolvedValue({ registration_enabled: true });
  });

  it('registers and shows the success message', async () => {
    vi.mocked(register).mockResolvedValue({ message: 'Check your email.' });
    renderPage();

    await fillForm();
    await userEvent.click(screen.getByRole('button', { name: /^register$/i }));

    expect(register).toHaveBeenCalledWith({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'secret-password',
      passwordConfirmation: 'secret-password',
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Check your email.');
  });

  it('shows validation errors per field', async () => {
    vi.mocked(register).mockRejectedValue(
      new ApiError(422, {
        message: 'Invalid',
        errors: {
          email: ['The email has already been taken.'],
          password: ['The password field must be at least 8 characters.'],
        },
      }),
    );
    renderPage();

    await fillForm();
    await userEvent.click(screen.getByRole('button', { name: /^register$/i }));

    expect(await screen.findByText('The email has already been taken.')).toBeInTheDocument();
    expect(
      screen.getByText('The password field must be at least 8 characters.'),
    ).toBeInTheDocument();
  });

  it('shows the server message when registration gets disabled meanwhile', async () => {
    vi.mocked(register).mockRejectedValue(
      new ApiError(403, { message: 'Registration is currently disabled.' }),
    );
    renderPage();

    await fillForm();
    await userEvent.click(screen.getByRole('button', { name: /^register$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Registration is currently disabled.',
    );
  });

  it('hides the form when registration is disabled', async () => {
    vi.mocked(fetchAuthConfig).mockResolvedValue({ registration_enabled: false });
    renderPage();

    expect(await screen.findByText(/registration is currently disabled/i)).toBeInTheDocument();
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to login/i })).toBeInTheDocument();
  });

  it('treats a failed config request as disabled', async () => {
    vi.mocked(fetchAuthConfig).mockRejectedValue(new ApiError(500, null));
    renderPage();

    expect(await screen.findByText(/registration is currently disabled/i)).toBeInTheDocument();
  });
});
