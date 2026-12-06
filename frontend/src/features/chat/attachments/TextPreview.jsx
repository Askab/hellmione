import { useEffect, useState } from 'react';
import { DownloadIcon, FileIcon } from '../../../components/icons';
import { downloadUrl, fetchTextPreview } from '../../../api/attachments';
import { formatBytes, TEXT_LANGUAGES } from './attachmentTypes';
import { highlightCode } from './codeHighlight';
import 'highlight.js/styles/github-dark.css';

const COLLAPSED_LINES = 12;

// Preview of a text/code file (like Discord): the first lines, expandable, highlighted for
// code. Only the beginning of the file is downloaded (see TEXT_PREVIEW_BYTES).
export default function TextPreview({ file, load = fetchTextPreview, highlight = highlightCode }) {
  const [preview, setPreview] = useState({ status: 'loading', text: '', truncated: false, html: null });
  const [expanded, setExpanded] = useState(false);
  const language = TEXT_LANGUAGES[file.ext] ?? null;

  useEffect(() => {
    let cancelled = false;
    load(file.url)
      .then(async ({ text, truncated }) => {
        const html = await highlight(text, language).catch(() => null);
        if (!cancelled) setPreview({ status: 'ready', text, truncated, html });
      })
      .catch(() => {
        if (!cancelled) setPreview({ status: 'error', text: '', truncated: false, html: null });
      });
    return () => {
      cancelled = true;
    };
  }, [file.url, language, load, highlight]);

  const lines = preview.text.split('\n');
  const long = lines.length > COLLAPSED_LINES;

  return (
    <div className="text-preview">
      <div className="text-preview__head">
        <FileIcon size={18} />
        <span className="text-preview__name" title={file.name}>{file.name}</span>
        <span className="text-preview__size">{formatBytes(file.size)}</span>
        <a className="attachment__icon-button" href={downloadUrl(file.url)} aria-label={`Download ${file.name}`} title="Download">
          <DownloadIcon size={18} />
        </a>
      </div>

      {preview.status === 'loading' && <p className="text-preview__hint">Loading preview…</p>}
      {preview.status === 'error' && <p className="text-preview__hint">No preview available.</p>}
      {preview.status === 'ready' && (
        <>
          <pre className={`text-preview__code${expanded ? ' is-expanded' : ''}`} style={{ '--collapsed-lines': COLLAPSED_LINES }}>
            {preview.html !== null ? (
              // highlight.js output: the file's text escaped, wrapped in its own spans only
              <code className={`hljs language-${language}`} dangerouslySetInnerHTML={{ __html: preview.html }} />
            ) : (
              <code className="hljs">{preview.text}</code>
            )}
          </pre>
          <div className="text-preview__foot">
            {(long || expanded) && (
              <button type="button" className="link-button" onClick={() => setExpanded((open) => !open)} aria-expanded={expanded}>
                {expanded ? 'Collapse' : `Expand (${lines.length} lines)`}
              </button>
            )}
            {preview.truncated && expanded && <span className="text-preview__hint">Only the beginning is shown – download the file to see all of it.</span>}
          </div>
        </>
      )}
    </div>
  );
}
