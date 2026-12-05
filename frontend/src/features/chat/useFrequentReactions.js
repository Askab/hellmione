import { useCallback, useEffect, useState } from 'react';
import { fetchFrequentReactions } from '../../api/chat';

export const DEFAULT_QUICK_REACTIONS = ['👍', '😱', '🤔', '❤️'];
const COUNT = 4;

// Most used reactions first, filled up with the defaults (always 4, no duplicates)
export function quickReactions(frequent) {
  return [...new Set([...frequent, ...DEFAULT_QUICK_REACTIONS])].slice(0, COUNT);
}

// The quick reaction row of the message menu (the user's most used reactions)
export function useFrequentReactions() {
  const [frequent, setFrequent] = useState([]);

  const reload = useCallback(() => {
    fetchFrequentReactions()
      .then((response) => setFrequent(response?.emojis ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchFrequentReactions()
      .then((response) => {
        if (!cancelled) setFrequent(response?.emojis ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return { emojis: quickReactions(frequent), reload };
}
