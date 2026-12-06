import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { fetchFrequentReactions } from '../../../src/api/chat';
import { useFrequentReactions } from '../../../src/features/chat/useFrequentReactions';

vi.mock('../../../src/api/chat', () => ({ fetchFrequentReactions: vi.fn() }));

describe('useFrequentReactions', () => {
  it('returns the same object between renders (memoized message rows depend on it)', async () => {
    vi.mocked(fetchFrequentReactions).mockResolvedValue({ emojis: ['😂'] });
    const { result, rerender } = renderHook(() => useFrequentReactions());
    await waitFor(() => expect(result.current.emojis[0]).toBe('😂'));

    const first = result.current;
    rerender();

    expect(result.current).toBe(first);
  });
});
