import { useEffect, useMemo, useRef, useState } from 'react';
import Avatar from '../../components/Avatar';
import { IMAGE_ACCEPT, validateImageFile } from '../../utils/files';

// Picture of a group: preview, choose, remove. `file` (new, not uploaded yet) or `url` (current).
export default function GroupPictureField({ name, url, file, onChoose, onRemove, disabled = false }) {
  const inputRef = useRef(null);
  const [error, setError] = useState('');
  const preview = useMemo(() => (file ? (URL.createObjectURL?.(file) ?? null) : null), [file]);

  useEffect(() => () => preview && URL.revokeObjectURL?.(preview), [preview]);

  const shown = file ? preview : url;

  return (
    <div className="group-picture">
      <Avatar user={{ name: name || '?', avatar_url: shown }} size={72} />
      <div className="group-picture__actions">
        <button type="button" className="pill-button" onClick={() => inputRef.current?.click()} disabled={disabled}>
          {shown ? 'Change picture' : 'Add a picture'}
        </button>
        {shown && (
          <button type="button" className="link-button" onClick={onRemove} disabled={disabled}>
            Remove
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          hidden
          accept={IMAGE_ACCEPT}
          data-testid="group-picture-input"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = '';
            if (!chosen) return;
            const problem = validateImageFile(chosen);
            setError(problem ?? '');
            if (!problem) onChoose(chosen);
          }}
        />
        {error && <p className="group-dialog__error" role="alert">{error}</p>}
      </div>
    </div>
  );
}
