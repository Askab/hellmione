import EmojiPicker from '../../components/emoji/EmojiPicker';
import { useCustomEmojis } from '../../components/emoji/useCustomEmojis';
import { reactionValue } from './messageText';

const PICKER_HEIGHT = 430;

// Emoji picker for adding a reaction, opened next to `anchor` (a DOMRect)
export default function ReactionPicker({ anchor, onPick, onClose }) {
  const { emojis } = useCustomEmojis();
  const below = anchor.bottom + PICKER_HEIGHT < window.innerHeight;

  return (
    <div
      className="reaction-picker"
      style={{ left: Math.min(Math.max(anchor.right, 432), window.innerWidth - 8), top: below ? anchor.bottom : anchor.top }}
    >
      <EmojiPicker
        customEmojis={emojis}
        placement={below ? 'bottom' : 'top'}
        onClose={onClose}
        onSelect={(emoji) => {
          onClose();
          onPick(reactionValue(emoji));
        }}
      />
    </div>
  );
}
