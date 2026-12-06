import { describe, expect, it } from 'vitest';
import { sanitizeInlineHtml, sanitizeRichHtml } from '../../src/utils/sanitizeHtml';

describe('sanitizeInlineHtml', () => {
  it('keeps inline formatting and span styles', () => {
    const html = '<b>B</b><span style="color: red;">red</span><sup>2</sup>';
    expect(sanitizeInlineHtml(html)).toBe(html);
  });

  it('removes scripts, event handlers and links', () => {
    expect(sanitizeInlineHtml('<b onclick="x()">a</b><script>alert(1)</script><a href="javascript:x">b</a>'))
      .toBe('<b>a</b>b');
  });

  it('removes images', () => {
    expect(sanitizeInlineHtml('x<img src=x onerror=alert(1)>')).toBe('x');
  });

  it('handles empty input', () => {
    expect(sanitizeInlineHtml(null)).toBe('');
  });
});

describe('sanitizeRichHtml', () => {
  it('keeps message formatting', () => {
    const html = '<p>Hi <b>there</b></p><ul><li>a</li></ul><blockquote>q</blockquote>';
    expect(sanitizeRichHtml(html)).toBe(html);
  });

  it('opens links in a new tab and drops javascript links', () => {
    expect(sanitizeRichHtml('<a href="https://x.dev">x</a>')).toBe(
      '<a href="https://x.dev" target="_blank" rel="noopener noreferrer nofollow">x</a>',
    );
    expect(sanitizeRichHtml('<a href="javascript:alert(1)">x</a>')).toBe('<a>x</a>');
  });

  it('rewrites legacy file previews to the API and removes unsafe images', () => {
    expect(sanitizeRichHtml('<img src="/file/preview/12" class="custom-emoticon">')).toBe(
      '<img src="/api/files/12" class="custom-emoticon">',
    );
    expect(sanitizeRichHtml('<p>x<img src="/somewhere/else.png"></p>')).toBe('<p>x</p>');
  });

  it('removes scripts and event handlers', () => {
    expect(sanitizeRichHtml('<p onclick="x()">a</p><script>alert(1)</script>')).toBe('<p>a</p>');
  });

  it('does not affect the inline sanitizer afterwards', () => {
    sanitizeRichHtml('<a href="https://x.dev">x</a>');
    expect(sanitizeInlineHtml('<a href="https://x.dev">x</a>')).toBe('x');
  });
});
