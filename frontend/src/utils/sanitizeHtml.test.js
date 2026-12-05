import { describe, expect, it } from 'vitest';
import { sanitizeInlineHtml } from './sanitizeHtml';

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
