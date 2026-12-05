import { useContext } from 'react';
import { CustomEmojiContext } from './CustomEmojiContext';

// { emojis (picker shape), reload } – or an empty list outside the provider
export function useCustomEmojis() {
  return useContext(CustomEmojiContext) ?? { emojis: [], reload: () => {} };
}
