import { describe, expect, it } from 'vitest';
import { mentionSuggestions } from '../../../src/components/editor/mentionSuggestions';

const MEMBERS = [{ id: 1, name: 'Santy' }, { id: 2, name: 'Leon' }, { id: 3, name: 'Éva' }, { id: 4, name: 'Galeon' }];

describe('mentionSuggestions', () => {
  it('lists matching members (names starting with it first) and the general mentions', () => {
    const items = mentionSuggestions('leo', MEMBERS, true);
    expect(items.map((item) => item.label)).toEqual(['Leon', 'Galeon']);

    expect(mentionSuggestions('', MEMBERS, true).map((item) => item.label)).toEqual([
      'Éva', 'Galeon', 'Leon', 'Santy', '@everyone', '@here', '@game', '@time',
    ]);
  });

  it('matches without accents and finds the general mentions by name', () => {
    expect(mentionSuggestions('eva', MEMBERS, true)[0].user.id).toBe(3);
    expect(mentionSuggestions('ti', MEMBERS, true).map((item) => item.type)).toEqual(['time']);
    expect(mentionSuggestions('e', MEMBERS, true).map((item) => item.type)).toContain('everyone');
  });

  it('has no @everyone / @here in private chats', () => {
    expect(mentionSuggestions('', MEMBERS, false).map((item) => item.type)).not.toContain('everyone');
    expect(mentionSuggestions('', MEMBERS, false).map((item) => item.type)).toContain('time');
  });
});
