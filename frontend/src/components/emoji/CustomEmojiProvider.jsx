import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchEmojis } from '../../api/emojis';
import { CustomEmojiContext } from './CustomEmojiContext';
import { toCustomEmoji } from './emojiData';

// Server emoticons (Settings → Emoticons) for the emoji picker and :name: suggestions
export function CustomEmojiProvider({ children }) {
  const [emojis, setEmojis] = useState([]);

  const reload = useCallback(() => {
    fetchEmojis()
      .then((list) => setEmojis(list.map(toCustomEmoji)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchEmojis()
      .then((list) => {
        if (!cancelled) setEmojis(list.map(toCustomEmoji));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(() => ({ emojis, reload }), [emojis, reload]);

  return <CustomEmojiContext value={value}>{children}</CustomEmojiContext>;
}
