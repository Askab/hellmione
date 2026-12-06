import { act, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { activateTheme, createTheme, deleteTheme, fetchThemes } from '../../../src/api/themes';
import { ThemeProvider } from '../../../src/features/theme/ThemeProvider';
import { useTheme } from '../../../src/features/theme/useTheme';

vi.mock('../../../src/api/themes');

const DEFAULT = { id: 1, name: 'Default', is_system: true, data: { 'accent-color': '#45cc2d' } };
const NEON = { id: 7, name: 'Neon', is_system: false, data: { 'accent-color': '#ff00ff' } };

// The latest context value, captured after each render
const captured = {};
function Probe() {
  const theme = useTheme();
  useEffect(() => {
    captured.api = theme;
  });
  return <p>{theme.status}:{theme.activeTheme?.name ?? 'none'}</p>;
}

const accent = () => document.documentElement.style.getPropertyValue('--accent');

describe('ThemeProvider', () => {
  beforeEach(() => {
    vi.mocked(fetchThemes).mockResolvedValue({ themes: [DEFAULT, NEON], active_theme_id: 7 });
  });

  afterEach(() => {
    document.documentElement.removeAttribute('style');
  });

  it('loads themes and applies the active one to <html>', async () => {
    render(<ThemeProvider><Probe /></ThemeProvider>);

    // The first test of the file also pays for loading the modules: allow more time
    expect(await screen.findByText('ready:Neon', {}, { timeout: 5000 })).toBeInTheDocument();
    // Applied by an effect after the render
    await waitFor(() => expect(accent()).toBe('#ff00ff'));
  });

  it('applies a live preview and goes back to the active theme', async () => {
    render(<ThemeProvider><Probe /></ThemeProvider>);
    await screen.findByText('ready:Neon');

    act(() => captured.api.setPreviewData({ 'accent-color': '#123456' }));
    expect(accent()).toBe('#123456');

    act(() => captured.api.setPreviewData(null));
    expect(accent()).toBe('#ff00ff');
  });

  it('activates a theme', async () => {
    vi.mocked(activateTheme).mockResolvedValue({ active_theme_id: 1 });
    render(<ThemeProvider><Probe /></ThemeProvider>);
    await screen.findByText('ready:Neon');

    await act(() => captured.api.activate(1));

    expect(screen.getByText('ready:Default')).toBeInTheDocument();
    expect(accent()).toBe('#45cc2d');
  });

  it('adds and activates a created theme', async () => {
    vi.mocked(createTheme).mockResolvedValue({ id: 9, name: 'Mine', is_system: false, data: {} });
    render(<ThemeProvider><Probe /></ThemeProvider>);
    await screen.findByText('ready:Neon');

    await act(() => captured.api.create('Mine', {}));

    expect(screen.getByText('ready:Mine')).toBeInTheDocument();
  });

  it('removes a theme and uses the fallback the server returns', async () => {
    vi.mocked(deleteTheme).mockResolvedValue({ active_theme_id: 1 });
    render(<ThemeProvider><Probe /></ThemeProvider>);
    await screen.findByText('ready:Neon');

    await act(() => captured.api.remove(7));

    expect(screen.getByText('ready:Default')).toBeInTheDocument();
    expect(captured.api.themes).toHaveLength(1);
  });

  it('keeps the default look when loading fails', async () => {
    vi.mocked(fetchThemes).mockRejectedValue(new Error('offline'));
    render(<ThemeProvider><Probe /></ThemeProvider>);

    expect(await screen.findByText('error:none')).toBeInTheDocument();
    await waitFor(() => expect(accent()).toBe('#45cc2d'));
  });
});

