import { useEffect, useState } from 'react';
import {
  AngleIcon,
  BracketsIcon,
  BrushIcon,
  CloseIcon,
  EyeIcon,
  FileIcon,
  HashIcon,
  MessagesIcon,
  MonitorIcon,
  PaletteIcon,
  PlusIcon,
  SaveIcon,
  SparklesIcon,
  TagIcon,
  TrashIcon,
  UserIcon,
  UsersIcon,
  WindowIcon,
} from '../../components/icons';
import { useTheme } from '../theme/useTheme';
import { ANIMATIONS, gradientCss, MAX_GRADIENT_COLORS, normalizeThemeData } from '../theme/themeUtils';
import './StyleSettings.css';

const NEW_THEME = 'new';

const LEFT_COLORS = [
  { key: 'accent-color', label: 'Accent Color', Icon: SparklesIcon },
  { key: 'bg-main-message-container', label: 'Message container Color', Icon: MessagesIcon },
  { key: 'bg-main-window', label: 'Modal window Color', Icon: WindowIcon, withOpacity: true },
  { key: 'group-name-color', label: 'Group name Color', Icon: UsersIcon },
  { key: 'group-title-color', label: 'Group title Color', Icon: HashIcon },
];

const RIGHT_COLORS = [
  { key: 'my-message-color', label: 'My message Color', Icon: MessagesIcon },
  { key: 'other-message-color', label: "Other's message Color", Icon: MessagesIcon },
  { key: 'title-brackets-color', label: 'User title brackets Color', Icon: BracketsIcon },
];

function draftFrom(theme) {
  return { name: theme?.name ?? 'New theme', data: normalizeThemeData(theme?.data) };
}

export default function StyleSettings() {
  const { status, themes, activeTheme, activate, create, update, remove, setPreviewData } = useTheme();

  if (status === 'loading') return <p role="status">Loading themes…</p>;
  if (status === 'error') return <p className="error-message" role="alert">Could not load themes.</p>;

  return (
    <StyleForm
      key={activeTheme?.id ?? 'none'}
      themes={themes}
      activeTheme={activeTheme}
      actions={{ activate, create, update, remove, setPreviewData }}
    />
  );
}

function StyleForm({ themes, activeTheme, actions }) {
  const [selection, setSelection] = useState(activeTheme?.id ?? NEW_THEME);
  const [draft, setDraft] = useState(() => draftFrom(activeTheme));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const { setPreviewData } = actions;
  const isNew = selection === NEW_THEME;
  const isSystem = !isNew && Boolean(activeTheme?.is_system);
  const { data } = draft;
  const { colors, angle } = data.body.gradient;

  // Live preview of the whole app while editing; restore the saved theme on close
  useEffect(() => {
    setPreviewData(data);
  }, [data, setPreviewData]);

  useEffect(() => () => setPreviewData(null), [setPreviewData]);

  const setData = (changes) => setDraft((current) => ({ ...current, data: { ...current.data, ...changes } }));

  const setGradient = (changes) =>
    setDraft((current) => ({
      ...current,
      data: {
        ...current.data,
        body: {
          ...current.data.body,
          gradient: { ...current.data.body.gradient, ...changes },
        },
      },
    }));

  const setAnimation = (animationClass) =>
    setDraft((current) => ({
      ...current,
      data: { ...current.data, body: { ...current.data.body, animationClass } },
    }));

  async function run(task, successMessage) {
    setBusy(true);
    setErrors({});
    setMessage('');
    setFormError('');
    try {
      await task();
      if (successMessage) setMessage(successMessage);
    } catch (error) {
      if (error.status === 422) {
        setErrors(error.data?.errors ?? {});
        setFormError(error.data?.message ?? 'Please check the theme settings.');
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  function handleSelect(event) {
    const id = Number(event.target.value);
    // Activating re-renders StyleSettings with a fresh form for the new theme
    run(() => actions.activate(id));
  }

  function handleNewTheme() {
    setSelection(NEW_THEME);
    setDraft((current) => ({ ...current, name: 'New theme' }));
    setMessage('');
  }

  function handleDelete() {
    if (!window.confirm(`Delete the theme "${activeTheme.name}"?`)) return;
    run(() => actions.remove(activeTheme.id));
  }

  function handleSave(event) {
    event.preventDefault();

    // System themes are read-only: saving them creates the user's own copy
    if (isNew || isSystem) {
      const name = isSystem && draft.name === activeTheme.name ? `${draft.name} (copy)` : draft.name;
      run(() => actions.create(name, data), 'Theme saved.');
    } else {
      run(() => actions.update(activeTheme.id, draft.name, data), 'Theme saved.');
    }
  }

  const fieldError = (key) => errors[`data.${key}`]?.[0];

  return (
    <form className="settings-page style-settings" onSubmit={handleSave} noValidate>
      <div className="settings-page__header">
        <BrushIcon />
        <div>
          <h3>Style</h3>
          <p>Personalize the look and feel of Hellmione.</p>
        </div>
      </div>

      <div className="style-theme-row">
        <label htmlFor="theme-select" className="style-theme-row__label">
          <PaletteIcon /> Theme
        </label>
        <select
          id="theme-select"
          className="text-input select-input"
          value={selection}
          onChange={handleSelect}
          disabled={busy}
        >
          {isNew && <option value={NEW_THEME}>New theme (unsaved)</option>}
          {themes.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {theme.name}{theme.is_system ? ' (System)' : ''}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn--icon" onClick={handleNewTheme} aria-label="New theme" title="New theme">
          <FileIcon />
        </button>
        <button
          type="button"
          className="btn btn--danger btn--icon"
          onClick={handleDelete}
          disabled={busy || isNew || isSystem}
          aria-label="Delete theme"
          title={isSystem ? 'System themes cannot be deleted' : 'Delete theme'}
        >
          <TrashIcon />
        </button>
      </div>

      <div className="style-grid">
        {/* Body background */}
        <fieldset className="style-panel">
          <legend className="style-panel__title">
            <MonitorIcon /> Body
          </legend>

          <p className="style-panel__subtitle" id="bg-colors-label">Background colors</p>
          <div className="gradient-colors" role="group" aria-labelledby="bg-colors-label">
            {colors.map((color, index) => (
              <div key={index} className="gradient-colors__swatch">
                <input
                  type="color"
                  value={color}
                  aria-label={`Background color ${index + 1}`}
                  onChange={(event) =>
                    setGradient({ colors: colors.map((item, i) => (i === index ? event.target.value : item)) })
                  }
                />
                {colors.length > 1 && (
                  <button
                    type="button"
                    className="gradient-colors__remove"
                    onClick={() => setGradient({ colors: colors.filter((_, i) => i !== index) })}
                    aria-label={`Remove background color ${index + 1}`}
                  >
                    <CloseIcon size={12} />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="btn btn--accent btn--icon"
              onClick={() => setGradient({ colors: [...colors, colors[colors.length - 1]] })}
              disabled={colors.length >= MAX_GRADIENT_COLORS}
              aria-label="Add background color"
            >
              <PlusIcon />
            </button>
            <button
              type="button"
              className="btn btn--danger btn--icon"
              onClick={() => setGradient({ colors: [colors[0]] })}
              disabled={colors.length === 1}
              aria-label="Keep only the first background color"
            >
              <TrashIcon />
            </button>
          </div>

          <div className="style-slider">
            <label htmlFor="gradient-angle"><AngleIcon /> Angle</label>
            <input
              id="gradient-angle"
              type="range"
              min={0}
              max={360}
              value={angle}
              onChange={(event) => setGradient({ angle: Number(event.target.value) })}
            />
            <output htmlFor="gradient-angle" className="style-slider__value">{angle}°</output>
          </div>

          <div className="style-select-row">
            <label htmlFor="theme-animation"><SparklesIcon /> Animation</label>
            <select
              id="theme-animation"
              className="text-input select-input"
              value={data.body.animationClass}
              onChange={(event) => setAnimation(event.target.value)}
            >
              {ANIMATIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </fieldset>

        {/* Preview */}
        <div className="style-panel style-preview" style={{ background: gradientCss(colors, angle) }}>
          <p className="style-panel__title"><EyeIcon /> Preview</p>
          <div className="style-preview__messages" style={{ background: data['bg-main-message-container'] }}>
            <div className="style-preview__message">
              <span className="style-preview__avatar"><UserIcon size={20} /></span>
              <span className="style-preview__bubble" style={{ background: data['my-message-color'], color: '#0b130b' }}>
                My message
              </span>
            </div>
            <div className="style-preview__message">
              <span className="style-preview__avatar"><UserIcon size={20} /></span>
              <span className="style-preview__bubble" style={{ background: data['other-message-color'], color: '#14181c' }}>
                Other&apos;s message
              </span>
            </div>
            <p className="style-preview__group" style={{ color: data['group-title-color'] }}>
              <UsersIcon size={20} /> Group title
            </p>
            <p className="style-preview__group" style={{ color: data['group-name-color'] }}>
              <HashIcon size={20} /> Group name
            </p>
            <p className="style-preview__title">
              Santy <span style={{ color: data['title-brackets-color'] }}>[</span>Lowcost Dev
              <span style={{ color: data['title-brackets-color'] }}>]</span>
            </p>
          </div>
        </div>

        {/* Colors */}
        <div className="style-colors">
          {LEFT_COLORS.map(({ key, label, Icon, withOpacity }) => (
            <div key={key} className="style-color-row">
              <label htmlFor={`color-${key}`}><Icon /> {label}</label>
              <input
                id={`color-${key}`}
                type="color"
                value={data[key]}
                onChange={(event) => setData({ [key]: event.target.value })}
                aria-invalid={Boolean(fieldError(key))}
              />
              {withOpacity && (
                <div className="style-color-row__opacity">
                  <label htmlFor="window-opacity">Opacity</label>
                  <input
                    id="window-opacity"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(data['opacity-window'] * 100)}
                    onChange={(event) => setData({ 'opacity-window': Number(event.target.value) / 100 })}
                  />
                  <output htmlFor="window-opacity">{Math.round(data['opacity-window'] * 100)}%</output>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="style-colors">
          {RIGHT_COLORS.map(({ key, label, Icon }) => (
            <div key={key} className="style-color-row">
              <label htmlFor={`color-${key}`}><Icon /> {label}</label>
              <input
                id={`color-${key}`}
                type="color"
                value={data[key]}
                onChange={(event) => setData({ [key]: event.target.value })}
              />
            </div>
          ))}
          <div className="style-color-row style-color-row--stacked">
            <label htmlFor="theme-name"><TagIcon /> Theme name</label>
            <input
              id="theme-name"
              className="text-input"
              maxLength={100}
              value={draft.name}
              onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'theme-name-error' : undefined}
            />
            {errors.name && <p className="field-error" id="theme-name-error">{errors.name[0]}</p>}
          </div>
        </div>
      </div>

      {isSystem && (
        <p className="style-settings__note">
          System themes can&apos;t be changed. Saving creates your own copy of this theme.
        </p>
      )}
      {message && <p className="status-message" role="status">{message}</p>}
      {formError && <p className="error-message" role="alert">{formError}</p>}

      <div className="settings-actions">
        <button type="submit" className="btn btn--primary style-settings__save" disabled={busy || !draft.name.trim()}>
          <SaveIcon /> {busy ? 'Saving…' : 'Save theme'}
        </button>
      </div>
    </form>
  );
}
