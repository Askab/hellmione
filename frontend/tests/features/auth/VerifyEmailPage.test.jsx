import { render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyEmail } from '../../../src/api/auth';
import { ApiError } from '../../../src/api/client';
import { renderWithRouter } from '../../support/renderWithRouter';
import VerifyEmailPage from '../../../src/features/auth/VerifyEmailPage';

vi.mock('../../../src/api/auth');

const URL = '/verify-email/5/abc123?expires=1700000000&signature=sig';

function renderPage() {
  return renderWithRouter(<VerifyEmailPage />, { path: '/verify-email/:id/:hash', url: URL });
}

describe('VerifyEmailPage', () => {
  beforeEach(() => {
    vi.mocked(verifyEmail).mockReset();
  });

  it('calls the API with id, hash and the signed query string', async () => {
    vi.mocked(verifyEmail).mockResolvedValue({ message: 'Verified.' });
    renderPage();

    expect(screen.getByRole('status')).toHaveTextContent(/verifying/i);
    expect(await screen.findByText('Verified.')).toBeInTheDocument();
    expect(verifyEmail).toHaveBeenCalledWith('5', 'abc123', '?expires=1700000000&signature=sig');
  });

  it('shows an expired-link message on 403', async () => {
    vi.mocked(verifyEmail).mockRejectedValue(new ApiError(403, { message: 'Invalid signature.' }));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid or has expired/i);
  });

  it('shows the server message when verification is rejected', async () => {
    vi.mocked(verifyEmail).mockRejectedValue(
      new ApiError(422, { message: 'This verification link has already been used.' }),
    );
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This verification link has already been used.',
    );
  });

  it('sends the one-time request only once in StrictMode', async () => {
    vi.mocked(verifyEmail).mockResolvedValue({ message: 'Verified.' });

    render(
      <StrictMode>
        <MemoryRouter initialEntries={[URL]}>
          <Routes>
            <Route path="/verify-email/:id/:hash" element={<VerifyEmailPage />} />
          </Routes>
        </MemoryRouter>
      </StrictMode>,
    );

    expect(await screen.findByText('Verified.')).toBeInTheDocument();
    expect(verifyEmail).toHaveBeenCalledTimes(1);
  });
});
