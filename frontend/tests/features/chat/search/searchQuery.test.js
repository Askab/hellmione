import { describe, expect, it } from 'vitest';
import { parseSearch, searchSuggestions } from '../../../../src/features/chat/search/searchQuery';

const MEMBERS = [{ id: 1, name: 'Santy' }, { id: 2, name: 'Leon' }, { id: 3, name: 'John Doe' }];

describe('parseSearch', () => {
  it('splits words and filters', () => {
    expect(parseSearch('from:leon has:IMAGE has:link before:2026-12-01 resident  evil', MEMBERS)).toEqual({
      params: { from: 2, has: ['image', 'link'], before: '2026-12-01', q: 'resident evil' },
      problems: [],
      words: ['resident', 'evil'],
    });
  });

  it('takes quoted names and phrases', () => {
    expect(parseSearch('from:"John Doe" "good night" during:2026-03-15', MEMBERS).params).toEqual({ from: 3, during: '2026-03-15', q: 'good night' });
  });

  it('keeps words with a colon that are not filters', () => {
    expect(parseSearch('meet at 12:30 http://x.com', MEMBERS).params.q).toBe('meet at 12:30 http://x.com');
  });

  it('reports unknown members, bad values and empty searches', () => {
    expect(parseSearch('from:Ada', MEMBERS).problems).toEqual(['No member called “Ada”.']);
    expect(parseSearch('has:sticker x', MEMBERS).problems[0]).toMatch(/has:/);
    expect(parseSearch('before:2026-02-31', MEMBERS).problems[0]).toMatch(/needs a date/);
    expect(parseSearch('after:yesterday', MEMBERS).problems[0]).toMatch(/needs a date/);
    expect(parseSearch('   ', MEMBERS).problems).toEqual(['Type something to search for.']);
  });
});

describe('searchSuggestions', () => {
  it('lists the filters while typing a new word', () => {
    expect(searchSuggestions('', MEMBERS).map((item) => item.label)).toEqual(['from:', 'has:', 'before:', 'after:', 'during:']);
    expect(searchSuggestions('evil fr', MEMBERS)).toEqual([expect.objectContaining({ label: 'from:', text: 'evil from:' })]);
  });

  it('suggests members after from: (quoting names with spaces)', () => {
    expect(searchSuggestions('from:jo', MEMBERS)).toEqual([expect.objectContaining({ label: 'John Doe', text: 'from:"John Doe" ' })]);
    expect(searchSuggestions('x from:', MEMBERS)).toHaveLength(3);
  });

  it('suggests values after has:', () => {
    expect(searchSuggestions('has:i', MEMBERS).map((item) => item.text)).toEqual(['has:image ']);
    expect(searchSuggestions('before:2026', MEMBERS)).toEqual([]);
  });
});
