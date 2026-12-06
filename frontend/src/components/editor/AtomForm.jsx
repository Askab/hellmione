import { useState } from 'react';
import { formatTimestamp, TIME_FORMATS } from './atoms';

const pad = (number) => String(number).padStart(2, '0');

// <input type="datetime-local"> value in the local time zone
function localInputValue(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function inAnHour(now = new Date()) {
  const date = new Date(now.getTime() + 3600_000);
  date.setMinutes(0, 0, 0);
  return date;
}

// The details of an @game / @time chip before it is inserted: `onInsert(value)` with
// { name } or { seconds, format }.
// Not a <form>: it sits inside the message box's form, and a nested form would make the
// browser submit (and reload the page). Enter and the buttons are handled here instead.
export default function AtomForm({ type, onInsert, onCancel, placement = 'top' }) {
  const [name, setName] = useState('');
  const [when, setWhen] = useState(() => localInputValue(inAnHour()));
  const [format, setFormat] = useState('f');
  const seconds = Math.round(new Date(when).getTime() / 1000);
  const valid = type === 'game' ? name.trim() !== '' : Number.isFinite(seconds);

  const submit = () => {
    if (valid) onInsert(type === 'game' ? { name: name.trim() } : { seconds, format });
  };

  return (
    <div
      className={`rich-editor__atom-form rich-editor__suggestions--${placement}`}
      role="form"
      onKeyDown={(event) => {
        // Never reaches the message box (it would send the message)
        event.stopPropagation();
        if (event.key === 'Escape') {
          event.preventDefault();
          onCancel();
        } else if (event.key === 'Enter' && event.target.tagName !== 'BUTTON') {
          event.preventDefault();
          submit();
        }
      }}
      aria-label={type === 'game' ? 'Mention a game' : 'Insert a time'}
    >
      {type === 'game' ? (
        <label>
          <span>🎮 Game</span>
          <input autoFocus value={name} maxLength={80} placeholder="e.g. Resident Evil 4" onChange={(event) => setName(event.target.value)} />
        </label>
      ) : (
        <>
          <label>
            <span>Time</span>
            <input autoFocus type="datetime-local" value={when} onChange={(event) => setWhen(event.target.value)} />
          </label>
          <label>
            <span>Shown as</span>
            <select value={format} onChange={(event) => setFormat(event.target.value)}>
              {Object.entries(TIME_FORMATS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
          {valid && <p className="rich-editor__atom-preview">Preview: {formatTimestamp(seconds, format)}</p>}
        </>
      )}
      <div className="rich-editor__atom-actions">
        <button type="button" className="link-button" onClick={onCancel}>Cancel</button>
        <button type="button" className="pill-button" disabled={!valid} onClick={submit}>Insert</button>
      </div>
    </div>
  );
}
