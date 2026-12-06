import DOMPurify from 'dompurify';

// Same allowlist as the backend HtmlSanitizerService: inline formatting only.
const INLINE_CONFIG = {
  ALLOWED_TAGS: ['b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike', 'sub', 'sup', 'span', 'br'],
  ALLOWED_ATTR: ['style'],
};

// For formatted user names (`html_name`). Use with dangerouslySetInnerHTML only.
export function sanitizeInlineHtml(html) {
  return DOMPurify.sanitize(html ?? '', INLINE_CONFIG);
}

// Same allowlist as the backend sanitizeRich(): legacy CKEditor message content.
const RICH_CONFIG = {
  ALLOWED_TAGS: [
    'p', 'br', 'hr', 'b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike', 'sub', 'sup', 'code', 'pre',
    'span', 'mark', 'a', 'ul', 'ol', 'li', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'img',
  ],
  // data-*: mention / time chips (see components/editor/atoms.js)
  ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'class', 'style', 'colspan', 'rowspan', 'data-mention', 'data-user-id', 'data-time', 'data-format'],
  ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|\/)/i,
};

// Legacy file links point to the old Blade route; the SPA serves files from /api/files
const LEGACY_FILE = /^\/file\/preview\/(\d+)$/;

function richHooks(node) {
  if (node.tagName === 'A' && node.hasAttribute('href')) {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer nofollow');
  }
  if (node.tagName === 'IMG') {
    const src = node.getAttribute('src') ?? '';
    const legacy = src.match(LEGACY_FILE);
    if (legacy) node.setAttribute('src', `/api/files/${legacy[1]}`);
    else if (!/^(\/api\/files\/\d+|https?:\/\/)/i.test(src)) node.remove();
  }
}

export function sanitizeRichHtml(html) {
  DOMPurify.addHook('afterSanitizeAttributes', richHooks);
  try {
    return DOMPurify.sanitize(html ?? '', RICH_CONFIG);
  } finally {
    DOMPurify.removeHook('afterSanitizeAttributes', richHooks);
  }
}
