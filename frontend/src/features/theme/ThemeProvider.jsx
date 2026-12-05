import { useCallback, useEffect, useMemo, useState } from 'react';
import * as themesApi from '../../api/themes';
import { ThemeContext } from './ThemeContext';
import { applyThemeToElement, DEFAULT_THEME_DATA } from './themeUtils';
import './theme.css';

// Loads the user's themes and applies the active one (or a live preview) to <html>.
export function ThemeProvider({ children }) {
  const [themes, setThemes] = useState([]);
  const [activeThemeId, setActiveThemeId] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [status, setStatus] = useState('loading');

  const reload = useCallback(async () => {
    try {
      const response = await themesApi.fetchThemes();
      setThemes(response.themes ?? []);
      setActiveThemeId(response.active_theme_id ?? null);
      setStatus('ready');
    } catch {
      // Keep the default look if themes can't be loaded
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    themesApi
      .fetchThemes()
      .then((response) => {
        if (!cancelled) {
          setThemes(response.themes ?? []);
          setActiveThemeId(response.active_theme_id ?? null);
          setStatus('ready');
        }
      })
      .catch(() => {
        // Keep the default look if themes can't be loaded
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const activeTheme = themes.find((theme) => theme.id === activeThemeId) ?? null;
  const appliedData = previewData ?? activeTheme?.data ?? DEFAULT_THEME_DATA;

  useEffect(() => {
    applyThemeToElement(document.documentElement, appliedData);
  }, [appliedData]);

  const activate = useCallback(async (id) => {
    await themesApi.activateTheme(id);
    setActiveThemeId(id);
  }, []);

  const create = useCallback(async (name, data) => {
    const theme = await themesApi.createTheme(name, data);
    setThemes((current) => [...current, theme]);
    setActiveThemeId(theme.id);
    return theme;
  }, []);

  const update = useCallback(async (id, name, data) => {
    const theme = await themesApi.updateTheme(id, name, data);
    setThemes((current) => current.map((item) => (item.id === id ? theme : item)));
    setActiveThemeId(id);
    return theme;
  }, []);

  const remove = useCallback(async (id) => {
    const response = await themesApi.deleteTheme(id);
    setThemes((current) => current.filter((item) => item.id !== id));
    setActiveThemeId(response?.active_theme_id ?? null);
  }, []);

  const value = useMemo(
    () => ({
      status,
      themes,
      activeTheme,
      activeThemeId,
      // Live preview while editing; pass null to go back to the active theme
      setPreviewData,
      activate,
      create,
      update,
      remove,
      reload,
    }),
    [status, themes, activeTheme, activeThemeId, activate, create, update, remove, reload],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
