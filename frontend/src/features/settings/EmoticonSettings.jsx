import { useEffect, useMemo, useRef, useState } from 'react';
import { createEmoji, deleteEmoji, fetchEmojis, replaceEmojiImage } from '../../api/emojis';
import {
  GridIcon,
  ImageIcon,
  InfoIcon,
  ListIcon,
  SearchIcon,
  SmileIcon,
  SortIcon,
  TrashIcon,
  UploadCloudIcon,
} from '../../components/icons';
import { useCustomEmojis } from '../../components/emoji/useCustomEmojis';
import { IMAGE_ACCEPT, nameFromFile, uploadErrorMessage, validateImageFile } from '../../utils/files';
import './EmoticonSettings.css';

const MAX_IMAGE_MB = 5;

const SORTS = {
  'name-asc': { label: 'Name (A–Z)', compare: (a, b) => a.name.localeCompare(b.name) },
  'name-desc': { label: 'Name (Z–A)', compare: (a, b) => b.name.localeCompare(a.name) },
  newest: { label: 'Newest', compare: (a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '') || b.id - a.id },
  oldest: { label: 'Oldest', compare: (a, b) => (a.created_at ?? '').localeCompare(b.created_at ?? '') || a.id - b.id },
};

export default function EmoticonSettings() {
  // Keeps the emoji picker's "Server" list up to date
  const { reload: reloadPicker } = useCustomEmojis();
  const [emojis, setEmojis] = useState([]);
  const [status, setStatus] = useState('loading');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('name-asc');
  const [view, setView] = useState('grid');
  const [pending, setPending] = useState(null); // { file, name, previewUrl }
  const [pendingError, setPendingError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const addInput = useRef(null);
  const replaceInput = useRef(null);
  const replaceTarget = useRef(null);

  useEffect(() => {
    let cancelled = false;
    fetchEmojis()
      .then((list) => {
        if (!cancelled) {
          setEmojis(list);
          setStatus('ready');
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Free the object URL of the pending preview
  useEffect(() => () => pending && URL.revokeObjectURL(pending.previewUrl), [pending]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return emojis
      .filter((emoji) => emoji.name.toLowerCase().includes(needle))
      .sort(SORTS[sort].compare);
  }, [emojis, query, sort]);

  function choose(file) {
    setError('');
    const validationError = validateImageFile(file, MAX_IMAGE_MB);
    if (validationError) {
      setError(validationError);
      return;
    }
    setPendingError('');
    setPending({ file, name: nameFromFile(file.name), previewUrl: URL.createObjectURL(file) });
  }

  async function handleAdd(event) {
    event.preventDefault();
    setBusyId('new');
    setPendingError('');
    try {
      const emoji = await createEmoji(pending.name, pending.file);
      setEmojis((current) => [...current, emoji]);
      setPending(null);
      reloadPicker();
    } catch (requestError) {
      setPendingError(
        requestError.status === 422
          ? (requestError.data?.errors?.name?.[0] ?? uploadErrorMessage(requestError))
          : uploadErrorMessage(requestError),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleReplace(emoji, file) {
    setError('');
    const validationError = validateImageFile(file, MAX_IMAGE_MB);
    if (validationError) {
      setError(validationError);
      return;
    }
    setBusyId(emoji.id);
    try {
      const updated = await replaceEmojiImage(emoji.id, file);
      setEmojis((current) => current.map((item) => (item.id === emoji.id ? updated : item)));
      reloadPicker();
    } catch (requestError) {
      setError(uploadErrorMessage(requestError));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(emoji) {
    if (!window.confirm(`Delete the emoticon :${emoji.name}:?`)) return;
    setError('');
    setBusyId(emoji.id);
    try {
      await deleteEmoji(emoji.id);
      setEmojis((current) => current.filter((item) => item.id !== emoji.id));
      reloadPicker();
    } catch {
      setError(`Could not delete :${emoji.name}:.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="settings-page emoticon-settings">
      <div className="settings-page__header">
        <SmileIcon />
        <div>
          <h3>Emoticons</h3>
          <p>Manage your custom emoticons for this server.</p>
        </div>
      </div>

      {pending ? (
        <form className="emoticon-new" onSubmit={handleAdd} noValidate>
          <img src={pending.previewUrl} alt="" className="emoticon-new__preview" />
          <div className="emoticon-new__field">
            <label htmlFor="emoticon-name">Name</label>
            <input
              id="emoticon-name"
              className="text-input"
              value={pending.name}
              maxLength={50}
              onChange={(event) => setPending((current) => ({ ...current, name: event.target.value }))}
              aria-invalid={Boolean(pendingError)}
              aria-describedby="emoticon-name-help"
            />
            <p id="emoticon-name-help" className={pendingError ? 'field-error' : 'emoticon-new__help'}>
              {pendingError || 'Letters, numbers, - and _ only. Used as :name: in chat.'}
            </p>
          </div>
          <div className="emoticon-new__actions">
            <button type="button" className="btn" onClick={() => setPending(null)}>Cancel</button>
            <button type="submit" className="btn btn--accent" disabled={busyId === 'new' || !pending.name.trim()}>
              <UploadCloudIcon size={20} /> {busyId === 'new' ? 'Uploading…' : 'Add emoticon'}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className={`emoticon-dropzone${dragging ? ' is-dragging' : ''}`}
          onClick={() => addInput.current.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files?.[0];
            if (file) choose(file);
          }}
        >
          <UploadCloudIcon size={52} />
          <span>
            <strong>Add emoticon</strong>
            <span>Click to upload an image or drag &amp; drop it here (PNG, JPG, GIF, WebP · max {MAX_IMAGE_MB} MB)</span>
          </span>
        </button>
      )}
      <input
        ref={addInput}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label="Emoticon image file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) choose(file);
        }}
      />
      <input
        ref={replaceInput}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label="Replacement image file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file && replaceTarget.current) handleReplace(replaceTarget.current, file);
        }}
      />

      {error && <p className="error-message" role="alert">{error}</p>}

      <div className="emoticon-toolbar">
        <label className="emoticon-search">
          <SearchIcon />
          <span className="sr-only">Search emoticons</span>
          <input
            type="search"
            placeholder="Search emoticons..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className="emoticon-sort">
          <SortIcon />
          <span className="sr-only">Sort emoticons</span>
          <select className="select-input" value={sort} onChange={(event) => setSort(event.target.value)}>
            {Object.entries(SORTS).map(([value, { label }]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <div className="emoticon-view" role="group" aria-label="View">
          <button
            type="button"
            className="btn btn--icon"
            aria-pressed={view === 'grid'}
            aria-label="Grid view"
            onClick={() => setView('grid')}
          >
            <GridIcon />
          </button>
          <button
            type="button"
            className="btn btn--icon"
            aria-pressed={view === 'list'}
            aria-label="List view"
            onClick={() => setView('list')}
          >
            <ListIcon />
          </button>
        </div>
      </div>

      {status === 'loading' && <p role="status">Loading emoticons…</p>}
      {status === 'error' && <p className="error-message" role="alert">Could not load emoticons.</p>}
      {status === 'ready' && visible.length === 0 && (
        <p className="emoticon-empty">{emojis.length ? 'No emoticons match your search.' : 'No emoticons yet.'}</p>
      )}

      <ul className={`emoticon-list emoticon-list--${view}`}>
        {visible.map((emoji) => (
          <li key={emoji.id} className="emoticon-card">
            <img src={emoji.url} alt="" className="emoticon-card__image" />
            <span className="emoticon-card__name">{emoji.name}</span>
            <div className="emoticon-card__actions">
              <button
                type="button"
                className="btn btn--icon"
                disabled={busyId === emoji.id}
                aria-label={`Replace image of ${emoji.name}`}
                onClick={() => {
                  replaceTarget.current = emoji;
                  replaceInput.current.click();
                }}
              >
                <ImageIcon />
              </button>
              <button
                type="button"
                className="btn btn--danger btn--icon"
                disabled={busyId === emoji.id}
                aria-label={`Delete ${emoji.name}`}
                onClick={() => handleDelete(emoji)}
              >
                <TrashIcon />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <footer className="emoticon-footer">
        <span><InfoIcon /> {emojis.length} {emojis.length === 1 ? 'emoticon' : 'emoticons'}</span>
        <span>
          Usage tip: Type <code>:name:</code> in chat to use an emoticon.
        </span>
      </footer>
    </div>
  );
}
