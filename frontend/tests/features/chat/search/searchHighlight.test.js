import { describe, expect, it } from 'vitest';
import { fold, highlightHtml } from '../../../../src/features/chat/search/searchHighlight';

describe('highlightHtml', () => {
  it('marks the words, ignoring case and accents', () => {
    expect(highlightHtml('<p>Szép Képek</p>', ['kepek', 'SZEP'])).toBe('<p><mark class="search-hit">Szép</mark> <mark class="search-hit">Képek</mark></p>');
  });

  it('only touches text, not tags or attributes', () => {
    expect(highlightHtml('<p><span style="color: red">red</span> <a href="https://red.example">link</a></p>', ['red'])).toBe(
      '<p><span style="color: red"><mark class="search-hit">red</mark></span> <a href="https://red.example">link</a></p>',
    );
  });

  it('merges overlapping matches and keeps text as text', () => {
    expect(highlightHtml('<p>abcd &lt;b&gt;</p>', ['abc', 'bcd', '<b>'])).toBe('<p><mark class="search-hit">abcd</mark> <mark class="search-hit">&lt;b&gt;</mark></p>');
  });

  it('leaves the html alone without words', () => {
    expect(highlightHtml('<p>x</p>', [])).toBe('<p>x</p>');
  });

  it('folds one character per character', () => {
    expect(fold('İÉő')).toHaveLength(3);
    expect(fold('Árvíztűrő')).toBe('arvizturo');
  });
});
