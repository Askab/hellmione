import { useCustomEmojis } from '../../components/emoji/useCustomEmojis';

const CUSTOM = /^:([A-Za-z0-9_-]+):$/;

// A reaction emoji: unicode as text, ":name:" as the server emoticon's image
// (or the code itself if the emoticon was deleted)
export default function ReactionEmoji({ emoji, size = 20 }) {
  const { emojis } = useCustomEmojis();
  const name = CUSTOM.exec(emoji)?.[1];

  if (!name) return <span className="reaction-emoji" aria-hidden="true">{emoji}</span>;

  const custom = emojis.find((item) => item.label === name);
  if (!custom) return <span className="reaction-emoji reaction-emoji--missing" aria-hidden="true">{emoji}</span>;

  return <img src={custom.url} alt="" className="reaction-emoji" style={{ width: size, height: size }} />;
}
