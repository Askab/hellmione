import { useEffect, useMemo, useRef, useState } from 'react';
import { SearchIcon } from '../icons';
import {
  EMOJI_CATEGORIES,
  loadEmojiData,
  searchEmojis,
  SKIN_TONES,
  withSkinTone,
} from './emojiData';
import { addRecentEmoji, getRecentEmojiIds, getSkinTone, setSkinTone } from './emojiPrefs';
import './EmojiPicker.css';

const COLUMNS = 9;

export function EmojiGlyph({ emoji, size = 28 }) {
  if (emoji.custom) {
    return <img src={emoji.url} alt="" className="emoji-glyph emoji-glyph--custom" style={{ width: size, height: size }} />;
  }
  return <span className="emoji-glyph" style={{ fontSize: size * 0.85 }} aria-hidden="true">{emoji.unicode}</span>;
}

const codeOf = (emoji) => `:${emoji.shortcodes[0]}:`;

// Discord-like emoji picker. `onSelect(emoji)` gets the emoji in the chosen skin tone;
// custom emoticons ({ custom, url, label }) are listed under "Server".
// `embedded`: inside another popover (the expression picker), which handles closing and position
export default function EmojiPicker({ customEmojis = [], onSelect, onClose, placement = 'top', embedded = false }) {
  const [index, setIndex] = useState(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [tone, setTone] = useState(getSkinTone);
  const [toneMenu, setToneMenu] = useState(false);
  const [preview, setPreview] = useState(null);
  const [recentIds] = useState(getRecentEmojiIds);
  const rootRef = useRef(null);
  const searchRef = useRef(null);
  const gridRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    loadEmojiData()
      .then((data) => {
        if (!cancelled) setIndex(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    searchRef.current?.focus();
    return () => {
      cancelled = true;
    };
  }, []);

  // Close on outside click / Escape
  useEffect(() => {
    if (embedded) return undefined;
    function handlePointer(event) {
      if (!rootRef.current?.contains(event.target)) onClose();
    }
    function handleKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    }
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey, true);
    };
  }, [onClose, embedded]);

  const sections = useMemo(() => {
    if (query.trim()) {
      return [{ id: 'search', label: 'Search results', emojis: searchEmojis(index, customEmojis, query) }];
    }
    if (!index) return [];

    const byId = new Map([...customEmojis.map((emoji) => [emoji.id, emoji]), ...index.byId]);
    const recent = recentIds.map((id) => byId.get(id)).filter(Boolean);

    return [
      ...(recent.length ? [{ id: 'recent', label: 'Recently used', icon: '🕘', emojis: recent }] : []),
      ...(customEmojis.length ? [{ id: 'custom', label: 'Server', icon: null, emojis: customEmojis }] : []),
      ...EMOJI_CATEGORIES.map((category) => ({
        ...category,
        emojis: index.emojis.filter((emoji) => category.groups.includes(emoji.group)),
      })),
    ];
  }, [index, customEmojis, query, recentIds]);

  function choose(emoji) {
    addRecentEmoji(emoji.id);
    onSelect(emoji.custom ? emoji : withSkinTone(emoji, tone));
  }

  function chooseTone(next) {
    setTone(next);
    setSkinTone(next);
    setToneMenu(false);
  }

  // Arrow keys move between emoji buttons (9 per row)
  function handleGridKeys(event) {
    const buttons = [...gridRef.current.querySelectorAll('.emoji-picker__emoji')];
    const current = buttons.indexOf(document.activeElement);
    if (current < 0) return;

    const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNS, ArrowUp: -COLUMNS };
    if (!(event.key in moves)) return;
    event.preventDefault();

    const next = current + moves[event.key];
    if (next < 0) searchRef.current.focus();
    else buttons[Math.min(next, buttons.length - 1)]?.focus();
  }

  function scrollToSection(id) {
    gridRef.current.querySelector(`[data-section="${id}"]`)?.scrollIntoView({ block: 'start' });
  }

  const toneSample = withSkinTone({ unicode: '👍', skins: index?.byId.get('1F44D')?.skins ?? null }, tone).unicode;

  return (
    <div
      ref={rootRef}
      className={`emoji-picker ${embedded ? 'emoji-picker--embedded' : `emoji-picker--${placement}`}`}
      role={embedded ? 'group' : 'dialog'}
      aria-label="Emoji picker"
      onMouseDown={(event) => {
        // Keep the editor selection while clicking inside the picker
        if (event.target.tagName !== 'INPUT') event.preventDefault();
      }}
    >
      <div className="emoji-picker__header">
        <label className="emoji-picker__search">
          <SearchIcon size={18} />
          <span className="sr-only">Search emoji</span>
          <input
            ref={searchRef}
            type="search"
            placeholder="Find the perfect emoji"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                gridRef.current.querySelector('.emoji-picker__emoji')?.focus();
              } else if (event.key === 'Enter') {
                event.preventDefault();
                const first = sections[0]?.emojis[0];
                if (first) choose(first);
              }
            }}
          />
        </label>
        <div className="emoji-picker__tone">
          <button
            type="button"
            className="emoji-picker__tone-button"
            onClick={() => setToneMenu((open) => !open)}
            aria-label={`Skin tone: ${SKIN_TONES[tone].label}`}
            aria-expanded={toneMenu}
          >
            {toneSample}
          </button>
          {toneMenu && (
            <div className="emoji-picker__tones" role="group" aria-label="Skin tones">
              {SKIN_TONES.map((option) => (
                <button
                  key={option.tone}
                  type="button"
                  className="emoji-picker__swatch"
                  style={{ background: option.swatch }}
                  onClick={() => chooseTone(option.tone)}
                  aria-label={option.label}
                  aria-pressed={tone === option.tone}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="emoji-picker__body">
        {!query.trim() && (
          <nav className="emoji-picker__nav" aria-label="Emoji categories">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                className="emoji-picker__nav-button"
                onClick={() => scrollToSection(section.id)}
                aria-label={section.label}
                title={section.label}
              >
                {section.icon ?? <EmojiGlyph emoji={section.emojis[0]} size={22} />}
              </button>
            ))}
          </nav>
        )}

        <div className="emoji-picker__grid" ref={gridRef} onKeyDown={handleGridKeys}>
          {failed && <p className="emoji-picker__empty" role="alert">Emoji could not be loaded.</p>}
          {!index && !failed && <p className="emoji-picker__empty" role="status">Loading emoji…</p>}
          {index && query.trim() && sections[0].emojis.length === 0 && (
            <p className="emoji-picker__empty">No emoji found.</p>
          )}

          {sections.map((section) =>
            section.emojis.length ? (
              <section key={section.id} data-section={section.id} aria-labelledby={`emoji-section-${section.id}`}>
                <h3 id={`emoji-section-${section.id}`} className="emoji-picker__section-title">{section.label}</h3>
                <div className="emoji-picker__emojis">
                  {section.emojis.map((emoji) => {
                    const shown = emoji.custom ? emoji : withSkinTone(emoji, tone);
                    return (
                      <button
                        key={emoji.id}
                        type="button"
                        className="emoji-picker__emoji"
                        aria-label={codeOf(emoji)}
                        onClick={() => choose(emoji)}
                        onMouseEnter={() => setPreview(shown)}
                        onFocus={() => setPreview(shown)}
                      >
                        <EmojiGlyph emoji={shown} />
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null,
          )}
        </div>
      </div>

      <div className="emoji-picker__preview" aria-live="polite">
        {preview ? (
          <>
            <EmojiGlyph emoji={preview} size={36} />
            <span>{codeOf(preview)}</span>
          </>
        ) : (
          <span className="emoji-picker__hint">Pick an emoji</span>
        )}
      </div>
    </div>
  );
}
