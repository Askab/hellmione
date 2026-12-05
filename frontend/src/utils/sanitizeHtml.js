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
