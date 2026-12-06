import { describe, expect, it } from 'vitest';
import { messageToPlainText, reactionValue } from '../../../src/features/chat/messageText';

describe('messageToPlainText', () => {
  it('keeps line breaks and paragraphs, and turns emoticons into :name:', () => {
    expect(messageToPlainText('<p>a <b>b</b><br>c</p><p>d <img alt=":troll:" src="/api/files/1"></p>')).toBe(
      'a b\nc\n\nd :troll:',
    );
  });

  it('decodes entities and handles empty content', () => {
    expect(messageToPlainText('<p>a &lt; b &amp; c</p>')).toBe('a < b & c');
    expect(messageToPlainText(null)).toBe('');
  });
});

describe('reactionValue', () => {
  it('uses :name: for custom emoticons and the character otherwise', () => {
    expect(reactionValue({ custom: true, label: 'troll' })).toBe(':troll:');
    expect(reactionValue({ unicode: '👍🏽' })).toBe('👍🏽');
  });
});
