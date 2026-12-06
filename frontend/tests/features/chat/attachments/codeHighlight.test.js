import { describe, expect, it } from 'vitest';
import { highlightCode } from '../../../../src/features/chat/attachments/codeHighlight';

describe('highlightCode', () => {
  it('highlights a known language and escapes the code', async () => {
    const html = await highlightCode('const a = "<b>";', 'javascript');

    expect(html).toContain('<span class="hljs-keyword">const</span>');
    expect(html).toContain('&lt;b&gt;');
    expect(html).not.toContain('<b>');
  });

  it('returns null for plain text or unknown languages', async () => {
    expect(await highlightCode('hello', null)).toBeNull();
    expect(await highlightCode('hello', 'klingon')).toBeNull();
  });
});
