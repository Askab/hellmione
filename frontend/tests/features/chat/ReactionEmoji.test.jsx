import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CustomEmojiContext } from '../../../src/components/emoji/CustomEmojiContext';
import ReactionEmoji from '../../../src/features/chat/ReactionEmoji';

function renderEmoji(emoji) {
  return render(
    <CustomEmojiContext value={{ emojis: [{ id: 'custom:1', custom: true, label: 'troll', url: '/api/files/2' }], reload() {} }}>
      <ReactionEmoji emoji={emoji} />
    </CustomEmojiContext>,
  );
}

describe('ReactionEmoji', () => {
  it('shows unicode emoji as text', () => {
    expect(renderEmoji('🔥').container).toHaveTextContent('🔥');
  });

  it('shows server emoticons as images', () => {
    expect(renderEmoji(':troll:').container.querySelector('img')).toHaveAttribute('src', '/api/files/2');
  });

  it('shows the code of a deleted emoticon', () => {
    const { container } = renderEmoji(':gone:');
    expect(container.querySelector('img')).toBeNull();
    expect(container).toHaveTextContent(':gone:');
  });
});
