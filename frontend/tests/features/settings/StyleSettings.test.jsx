import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../src/api/client';
import { renderWithProviders } from '../../support/renderWithProviders';
import StyleSettings from '../../../src/features/settings/StyleSettings';

const THEME_DATA = {
  body: { animationClass: '', gradient: { colors: ['#2c2d32'], angle: 90 } },
  'accent-color': '#45cc2d',
  'bg-main-window': '#2c2d32',
  'bg-main-message-container': '#2c2d32',
  'opacity-window': 1,
  'group-name-color': '#b5e61d',
  'group-title-color': '#b5e61d',
  'my-message-color': '#55af56',
  'other-message-color': '#f0f0f0',
  'title-brackets-color': '#499144',
};

const SYSTEM = { id: 1, name: 'Default', is_system: true, data: THEME_DATA };
const OWN = { id: 7, name: 'Neon', is_system: false, data: { ...THEME_DATA, 'accent-color': '#ff00ff' } };

function renderPage(active = SYSTEM, theme = {}) {
  return renderWithProviders(<StyleSettings />, {
    theme: { themes: [SYSTEM, OWN], activeTheme: active, activeThemeId: active.id, ...theme },
  });
}

const save = () => userEvent.click(screen.getByRole('button', { name: /save theme/i }));

describe('StyleSettings', () => {
  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('loads the active theme into the form', () => {
    renderPage(OWN);

    expect(screen.getByLabelText('Theme')).toHaveValue('7');
    expect(screen.getByLabelText('Accent Color')).toHaveValue('#ff00ff');
    expect(screen.getByLabelText('Theme name')).toHaveValue('Neon');
  });

  it('previews changes live and restores the saved theme on close', () => {
    const { theme, unmount } = renderPage();

    fireEvent.input(screen.getByLabelText('Accent Color'), { target: { value: '#123456' } });

    expect(theme.setPreviewData).toHaveBeenLastCalledWith(expect.objectContaining({ 'accent-color': '#123456' }));

    unmount();
    expect(theme.setPreviewData).toHaveBeenLastCalledWith(null);
  });

  it('activates another theme from the select', async () => {
    const { theme } = renderPage();

    await userEvent.selectOptions(screen.getByLabelText('Theme'), '7');

    expect(theme.activate).toHaveBeenCalledWith(7);
  });

  it('saving a system theme creates a copy', async () => {
    const { theme } = renderPage(SYSTEM);

    await save();

    expect(theme.create).toHaveBeenCalledWith('Default (copy)', expect.objectContaining({ 'accent-color': '#45cc2d' }));
    expect(theme.update).not.toHaveBeenCalled();
  });

  it('saving an own theme updates it', async () => {
    const { theme } = renderPage(OWN);

    await userEvent.clear(screen.getByLabelText('Theme name'));
    await userEvent.type(screen.getByLabelText('Theme name'), 'Neon 2');
    await save();

    expect(theme.update).toHaveBeenCalledWith(7, 'Neon 2', expect.any(Object));
    expect(await screen.findByText('Theme saved.')).toBeInTheDocument();
  });

  it('creates a new theme from the "New theme" button', async () => {
    const { theme } = renderPage(OWN);

    await userEvent.click(screen.getByRole('button', { name: 'New theme' }));

    expect(screen.getByLabelText('Theme')).toHaveValue('new');
    expect(screen.getByLabelText('Theme name')).toHaveValue('New theme');

    await save();
    expect(theme.create).toHaveBeenCalledWith('New theme', expect.objectContaining({ 'accent-color': '#ff00ff' }));
  });

  it('edits the background gradient', async () => {
    const { theme } = renderPage();

    await userEvent.click(screen.getByRole('button', { name: 'Add background color' }));
    fireEvent.input(screen.getByLabelText('Background color 2'), { target: { value: '#ff0000' } });
    fireEvent.change(screen.getByLabelText(/angle/i), { target: { value: '45' } });
    await userEvent.selectOptions(screen.getByLabelText(/animation/i), 'theme-aurora');
    await save();

    expect(theme.create).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        body: { animationClass: 'theme-aurora', gradient: { colors: ['#2c2d32', '#ff0000'], angle: 45 } },
      }),
    );
  });

  it('removes a background color but keeps at least one', async () => {
    renderPage();

    expect(screen.queryByRole('button', { name: 'Remove background color 1' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Add background color' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove background color 2' }));

    expect(screen.queryByLabelText('Background color 2')).not.toBeInTheDocument();
  });

  it('sets the window opacity', async () => {
    const { theme } = renderPage();

    fireEvent.change(screen.getByLabelText('Opacity'), { target: { value: '70' } });
    await save();

    expect(theme.create).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ 'opacity-window': 0.7 }));
  });

  it('cannot delete a system theme', () => {
    renderPage(SYSTEM);

    expect(screen.getByRole('button', { name: 'Delete theme' })).toBeDisabled();
  });

  it('deletes an own theme after confirmation', async () => {
    const { theme } = renderPage(OWN);

    await userEvent.click(screen.getByRole('button', { name: 'Delete theme' }));

    expect(theme.remove).toHaveBeenCalledWith(7);
  });

  it('shows the name error from the server', async () => {
    const create = vi.fn().mockRejectedValue(
      new ApiError(422, { message: 'Invalid', errors: { name: ['The name field is required.'] } }),
    );
    renderPage(SYSTEM, { create });

    await save();

    expect(await screen.findByText('The name field is required.')).toBeInTheDocument();
  });

  it('disables saving without a theme name', async () => {
    renderPage(OWN);

    await userEvent.clear(screen.getByLabelText('Theme name'));

    expect(screen.getByRole('button', { name: /save theme/i })).toBeDisabled();
  });

  it('shows an error when themes could not be loaded', () => {
    renderWithProviders(<StyleSettings />, { theme: { status: 'error' } });

    expect(screen.getByRole('alert')).toHaveTextContent(/could not load themes/i);
  });
});
