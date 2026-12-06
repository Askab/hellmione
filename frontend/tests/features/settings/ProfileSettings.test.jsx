import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteNameplate,
  fetchBorders,
  updateProfile,
  uploadAvatar,
  uploadCover,
  uploadNameplate,
} from '../../../src/api/profile';
import { ApiError } from '../../../src/api/client';
import { makeFile, renderWithProviders, testProfile } from '../../support/renderWithProviders';
import ProfileSettings from '../../../src/features/settings/ProfileSettings';

vi.mock('../../../src/api/profile');

const BORDERS = [
  { id: 3, name: 'Pride', author: 'Pixabay', url: '/api/files/10' },
  { id: 4, name: 'Balloons', author: 'GDJ', url: '/api/files/11' },
];

function renderPage(profile = {}) {
  return renderWithProviders(<ProfileSettings />, {
    profile: { profile: { ...testProfile, ...profile } },
  });
}

describe('ProfileSettings', () => {
  beforeEach(() => {
    vi.mocked(fetchBorders).mockResolvedValue(BORDERS);
    vi.mocked(updateProfile).mockReset();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('fills the form from the profile', async () => {
    renderPage({ status_text: 'Working' });

    expect(screen.getByRole('textbox', { name: 'Name' }).innerHTML).toBe('<b>Santy</b>');
    expect(screen.getByLabelText('Title')).toHaveValue('Lowcost Dev');
    expect(screen.getByLabelText('Status text')).toHaveValue('Working');
    expect(await screen.findByRole('radio', { name: /pride/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /empty border/i })).toBeChecked();
  });

  it('saves name, title, status and selected border', async () => {
    const saved = { ...testProfile, title: 'Boss' };
    vi.mocked(updateProfile).mockResolvedValue(saved);
    const { profile } = renderPage();

    await userEvent.click(await screen.findByRole('radio', { name: /balloons/i }));
    await userEvent.clear(screen.getByLabelText('Title'));
    await userEvent.type(screen.getByLabelText('Title'), 'Boss');
    await userEvent.type(screen.getByLabelText('Status text'), 'Away');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(updateProfile).toHaveBeenCalledWith({
      name: '<b>Santy</b>',
      title: 'Boss',
      status_text: 'Away',
      profile_picture_border_id: 4,
    });
    expect(profile.setProfile).toHaveBeenCalledWith(saved);
    expect(await screen.findByRole('status')).toHaveTextContent(/saved/i);
  });

  it('sends empty title and status as null', async () => {
    vi.mocked(updateProfile).mockResolvedValue(testProfile);
    renderPage({ title: null });

    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({ title: null, status_text: null }));
  });

  it('shows validation errors next to the fields', async () => {
    vi.mocked(updateProfile).mockRejectedValue(
      new ApiError(422, { message: 'Invalid', errors: { name: ['The name field is required.'] } }),
    );
    renderPage();

    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText('The name field is required.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows a general error when saving fails', async () => {
    vi.mocked(updateProfile).mockRejectedValue(new ApiError(500, null));
    renderPage();

    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not save/i);
  });

  // ── Name plate ─────────────────────────────────────────────────────────────

  it('uploads a name plate and updates the profile', async () => {
    vi.mocked(uploadNameplate).mockResolvedValue({ nameplate_url: '/api/files/30' });
    const { profile } = renderPage();
    const file = makeFile('plate.gif', 2048, 'image/gif');

    await userEvent.upload(screen.getByLabelText('Name plate file'), file);

    expect(uploadNameplate).toHaveBeenCalledWith(file);
    expect(profile.patchProfile).toHaveBeenCalledWith({ nameplate_url: '/api/files/30' });
  });

  it('rejects a name plate over 10 MB before uploading', async () => {
    renderPage();

    await userEvent.upload(screen.getByLabelText('Name plate file'), makeFile('huge.png', 11 * 1024 * 1024));

    expect(uploadNameplate).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/at most 10 MB/);
  });

  it('shows the server error when the name plate upload fails', async () => {
    vi.mocked(uploadNameplate).mockRejectedValue(
      new ApiError(422, { message: 'Invalid', errors: { image: ['The image field must be a file of type: png.'] } }),
    );
    renderPage();

    await userEvent.upload(screen.getByLabelText('Name plate file'), makeFile('plate.png'));

    expect(await screen.findByRole('alert')).toHaveTextContent('The image field must be a file of type: png.');
  });

  it('previews the name plate behind the name', () => {
    renderPage({ nameplate_url: '/api/files/30' });

    const preview = screen.getByTestId('nameplate');
    expect(preview).toHaveClass('nameplate--has-image');
    expect(within(preview).getByText('Santy')).toBeInTheDocument();
  });

  it('removes the name plate after confirmation', async () => {
    vi.mocked(deleteNameplate).mockResolvedValue(null);
    const { profile } = renderPage({ nameplate_url: '/api/files/30' });

    await userEvent.click(screen.getByRole('button', { name: 'Remove name plate' }));

    expect(deleteNameplate).toHaveBeenCalled();
    expect(profile.patchProfile).toHaveBeenCalledWith({ nameplate_url: null });
  });

  it('keeps the name plate when removal is cancelled', async () => {
    window.confirm.mockReturnValue(false);
    renderPage({ nameplate_url: '/api/files/30' });

    await userEvent.click(screen.getByRole('button', { name: 'Remove name plate' }));

    expect(deleteNameplate).not.toHaveBeenCalled();
  });

  it('hides the remove button when there is no name plate', () => {
    renderPage();

    expect(screen.queryByRole('button', { name: 'Remove name plate' })).not.toBeInTheDocument();
  });

  // ── Pictures ───────────────────────────────────────────────────────────────

  it('uploads a profile picture and replaces the profile', async () => {
    const updated = { ...testProfile, avatar_url: '/api/files/40' };
    vi.mocked(uploadAvatar).mockResolvedValue(updated);
    const { profile } = renderPage();

    await userEvent.upload(screen.getByLabelText('Profile picture file'), makeFile('me.jpg', 1024, 'image/jpeg'));

    expect(uploadAvatar).toHaveBeenCalled();
    expect(profile.setProfile).toHaveBeenCalledWith(updated);
  });

  it('uploads a cover picture', async () => {
    vi.mocked(uploadCover).mockResolvedValue(testProfile);
    renderPage();

    await userEvent.upload(screen.getByLabelText('Cover picture file'), makeFile('cover.webp', 1024, 'image/webp'));

    expect(uploadCover).toHaveBeenCalled();
  });

  it('rejects unsupported picture types', async () => {
    renderPage();

    await userEvent.upload(
      screen.getByLabelText('Profile picture file'),
      makeFile('doc.pdf', 1024, 'application/pdf'),
      { applyAccept: false },
    );

    expect(uploadAvatar).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/only png/i);
  });
});
