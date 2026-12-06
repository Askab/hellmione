import { describe, expect, it } from 'vitest';
import { DEFAULT_QUICK_REACTIONS, quickReactions } from '../../../src/features/chat/useFrequentReactions';

describe('quickReactions', () => {
  it('uses the defaults without history', () => {
    expect(quickReactions([])).toEqual(DEFAULT_QUICK_REACTIONS);
  });

  it('puts the most used first and fills up without duplicates', () => {
    expect(quickReactions(['😂', '👍'])).toEqual(['😂', '👍', '😱', '🤔']);
  });

  it('shows at most four', () => {
    expect(quickReactions(['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'])).toEqual(['1️⃣', '2️⃣', '3️⃣', '4️⃣']);
  });
});
