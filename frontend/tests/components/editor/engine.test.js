import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearFormatting,
  hasSelection,
  insertEmoji,
  insertLineBreak,
  insertPlainText,
  isFormatActive,
  plainInsertionPoint,
  setStyle,
  shortcodeBeforeCaret,
  styleValue,
  toggleFormat,
} from '../../../src/components/editor/engine';
import { getOffsets, rangeFromOffsets } from '../../../src/components/editor/selection';
import { mentionAtom } from '../../../src/components/editor/atoms';
import { insertAtom, mentionBeforeCaret, setStyle as setStyleForAtoms, toggleFormat as toggleForAtoms } from '../../../src/components/editor/engine';

let root;

function editor(html) {
  root = document.createElement('div');
  root.innerHTML = html;
  document.body.replaceChildren(root);
  return root;
}

// Select the first occurrence of `text` (across nodes) by character offsets
function select(text, occurrence = 0) {
  let start = -1;
  for (let i = 0; i <= occurrence; i++) start = root.textContent.indexOf(text, start + 1);
  if (start < 0) throw new Error(`"${text}" not found`);
  return rangeFromOffsets(root, start, start + text.length);
}

describe('editor engine', () => {
  beforeEach(() => editor(''));

  it('requires a non-empty selection', () => {
    editor('hello');
    expect(hasSelection(root, rangeFromOffsets(root, 2))).toBe(false);
    expect(hasSelection(root, select('ell'))).toBe(true);
    expect(hasSelection(root, null)).toBe(false);
  });

  it('bolds only the selected text', () => {
    editor('hello world');
    toggleFormat(root, select('world'), 'bold');
    expect(root.innerHTML).toBe('hello <b>world</b>');
  });

  it('bolds part of a word inside other formatting', () => {
    editor('<i>hello</i>');
    toggleFormat(root, select('ell'), 'bold');
    expect(root.innerHTML).toBe('<i>h</i><b><i>ell</i></b><i>o</i>');
  });

  it('toggles a format off when the whole selection has it', () => {
    editor('<b>hello world</b>');
    const range = select('world');
    expect(isFormatActive(root, range, 'bold')).toBe(true);

    toggleFormat(root, range, 'bold');

    expect(root.innerHTML).toBe('<b>hello </b>world');
  });

  it('turns a format on for a partly formatted selection', () => {
    editor('<b>ab</b>cd');
    const range = select('abcd');
    expect(isFormatActive(root, range, 'bold')).toBe(false);

    toggleFormat(root, range, 'bold');

    expect(root.innerHTML).toBe('<b>abcd</b>');
  });

  it('treats strong/em/del as bold/italic/strike', () => {
    editor('<strong>a</strong><em>b</em><del>c</del>');
    expect(isFormatActive(root, select('a'), 'bold')).toBe(true);
    expect(isFormatActive(root, select('b'), 'italic')).toBe(true);
    expect(isFormatActive(root, select('c'), 'strike')).toBe(true);
  });

  it('subscript and superscript exclude each other', () => {
    editor('x2');
    toggleFormat(root, select('2'), 'superscript');
    expect(root.innerHTML).toBe('x<sup>2</sup>');

    toggleFormat(root, select('2'), 'subscript');
    expect(root.innerHTML).toBe('x<sub>2</sub>');
  });

  it('keeps the selection on the same text after formatting', () => {
    editor('hello world');
    const after = toggleFormat(root, select('lo wo'), 'italic');
    expect(after.toString()).toBe('lo wo');
    expect(getOffsets(root, after)).toEqual({ start: 3, end: 8 });
  });

  it('sets a style on the selection only', () => {
    editor('red text');
    setStyle(root, select('red'), 'color', 'rgb(255, 0, 0)');
    expect(root.innerHTML).toBe('<span style="color: rgb(255, 0, 0);">red</span> text');
  });

  it('replaces the same style inside the selection instead of nesting it', () => {
    editor('<span style="color: red;">abc</span>');
    setStyle(root, select('b'), 'color', 'blue');
    expect(root.innerHTML).toBe(
      '<span style="color: red;">a</span><span style="color: blue;">b</span><span style="color: red;">c</span>',
    );
  });

  it('keeps other styles when changing one', () => {
    editor('<span style="color: red; font-size: 18px;">abc</span>');
    setStyle(root, select('abc'), 'fontSize', '');
    expect(root.innerHTML).toBe('<span style="color: red;">abc</span>');
  });

  it('adds a style to the selected span instead of nesting', () => {
    editor('a<span style="font-size: 18px;">b</span>c');
    setStyle(root, select('b'), 'color', 'red');
    expect(root.innerHTML).toBe('a<span style="font-size: 18px; color: red;">b</span>c');
  });

  it('removes a style and drops empty spans', () => {
    editor('<span style="font-family: Pricedown;">abc</span>');
    setStyle(root, select('abc'), 'fontFamily', '');
    expect(root.innerHTML).toBe('abc');
  });

  it('reports the shared style value of the selection', () => {
    editor('<span style="font-size: 18px;">ab</span>cd');
    expect(styleValue(root, select('ab'), 'fontSize')).toBe('18px');
    expect(styleValue(root, select('abcd'), 'fontSize')).toBe('');
  });

  it('merges neighbours with the same format', () => {
    editor('<b>a</b>b<b>c</b>');
    toggleFormat(root, select('b'), 'bold');
    expect(root.innerHTML).toBe('<b>abc</b>');
  });

  it('formats a selection spanning a line break', () => {
    editor('one<br>two');
    const range = rangeFromOffsets(root, 1, 6);
    toggleFormat(root, range, 'underline');
    expect(root.innerHTML).toBe('o<u>ne<br>tw</u>o');
  });

  it('clears all formatting from the selection', () => {
    editor('<b><i>bold</i></b> <span style="color: red;">red</span>');
    clearFormatting(root, rangeFromOffsets(root, 0, root.textContent.length));
    expect(root.innerHTML).toBe('bold red');
  });

  // ── Typing and inserting ────────────────────────────────────────────────

  it('types after a formatted run as plain text', () => {
    editor('<b>bold</b>');
    expect(plainInsertionPoint(root, rangeFromOffsets(root, 4))).toEqual({ parent: root, index: 1 });
    expect(plainInsertionPoint(root, rangeFromOffsets(root, 0))).toEqual({ parent: root, index: 0 });
    expect(plainInsertionPoint(root, rangeFromOffsets(root, 2))).toBeNull();
  });

  it('inserts pasted text without formatting', () => {
    editor('<b>ab</b>');
    const caret = insertPlainText(root, rangeFromOffsets(root, 2), 'cd', true);
    expect(root.innerHTML).toBe('<b>ab</b>cd');
    expect(getOffsets(root, caret)).toEqual({ start: 4, end: 4 });
  });

  it('replaces the selection and keeps line breaks in multiline mode', () => {
    editor('hello world');
    insertPlainText(root, select('world'), 'a\nb', true);
    expect(root.innerHTML).toBe('hello a<br>b');
  });

  it('turns line breaks into spaces in single-line mode', () => {
    editor('');
    const caret = insertPlainText(root, rangeFromOffsets(root, 0), 'a\r\nb', false);
    expect(root.innerHTML).toBe('a b');
    expect(getOffsets(root, caret).start).toBe(3);
  });

  it('inserts a line break at the caret', () => {
    editor('ab');
    const caret = insertLineBreak(root, rangeFromOffsets(root, 1));
    expect(root.innerHTML).toBe('a<br>b');
    expect(getOffsets(root, caret).start).toBe(2);
  });

  // ── Emoji ───────────────────────────────────────────────────────────────

  it('inserts a unicode emoji as text', () => {
    editor('ab');
    const caret = insertEmoji(root, rangeFromOffsets(root, 1), { unicode: '😂' }, true);
    expect(root.innerHTML).toBe('a😂b');
    expect(getOffsets(root, caret).start).toBe(1 + '😂'.length);
  });

  it('inserts a custom emoticon as one image character', () => {
    editor('ab');
    const caret = insertEmoji(root, rangeFromOffsets(root, 1), { custom: true, label: 'troll', url: '/api/files/2' }, true);
    expect(root.innerHTML).toBe('a<img src="/api/files/2" alt=":troll:" class="custom-emoticon">b');
    expect(getOffsets(root, caret).start).toBe(2);
  });

  it('keeps selections correct around images', () => {
    editor('a<img src="/api/files/2" class="custom-emoticon">bc');
    toggleFormat(root, rangeFromOffsets(root, 2, 4), 'bold');
    expect(root.innerHTML).toBe('a<img src="/api/files/2" class="custom-emoticon"><b>bc</b>');
  });

  it('does not drop images when normalizing', () => {
    editor('<b><img src="/api/files/2" class="custom-emoticon"></b>x');
    toggleFormat(root, rangeFromOffsets(root, 1, 2), 'italic');
    expect(root.querySelector('img')).not.toBeNull();
  });

  it('finds a :code being typed before the caret', () => {
    editor('hello :jo');
    const match = shortcodeBeforeCaret(root, rangeFromOffsets(root, 9));
    expect(match.code).toBe('jo');
    expect(match.range.toString()).toBe(':jo');
  });

  it('ignores colons inside words, too short codes and selections', () => {
    editor('time10:30 :j');
    expect(shortcodeBeforeCaret(root, rangeFromOffsets(root, 9))).toBeNull();
    expect(shortcodeBeforeCaret(root, rangeFromOffsets(root, 12))).toBeNull();
    expect(shortcodeBeforeCaret(root, rangeFromOffsets(root, 0, 3))).toBeNull();
  });

  describe('chips (atoms)', () => {
    const chip = '<span class="mention" data-mention="user" data-user-id="2" data-atom="" contenteditable="false">@Leon</span>';

    it('counts a chip as one character', () => {
      editor(`hi ${chip}!`);
      const range = document.createRange();
      range.setStart(root.lastChild, 1);
      expect(getOffsets(root, range).start).toBe(5);
      expect(rangeFromOffsets(root, 4).startContainer).toBe(root);
    });

    it('formats around a chip without splitting or unwrapping it', () => {
      editor(`ab ${chip} cd`);
      const range = rangeFromOffsets(root, 1, 5);

      toggleForAtoms(root, range, 'bold');

      expect(root.querySelectorAll('[data-atom]')).toHaveLength(1);
      expect(root.querySelector('[data-atom]').textContent).toBe('@Leon');
      expect(root.querySelector('b').innerHTML).toContain(chip);
    });

    it('never puts a style on the chip itself', () => {
      editor(chip);
      setStyleForAtoms(root, rangeFromOffsets(root, 0, 1), 'color', 'red');

      expect(root.querySelector('[data-atom]').getAttribute('style')).toBeNull();
      expect(root.querySelector('span[style]').firstChild.hasAttribute('data-atom')).toBe(true);
    });

    it('replaces a typed "@query" with a chip and a space', () => {
      editor('hey @le');
      const match = mentionBeforeCaret(root, rangeFromOffsets(root, 7));
      expect(match.query).toBe('le');

      const caret = insertAtom(root, match.range, mentionAtom('user', { id: 2, name: 'Leon' }));

      expect(root.innerHTML).toBe(`hey ${chip}&nbsp;`);
      expect(getOffsets(root, caret).start).toBe(6);
    });

    it('only sees "@" at a word start', () => {
      editor('mail@example');
      expect(mentionBeforeCaret(root, rangeFromOffsets(root, 12))).toBeNull();
      editor('@');
      expect(mentionBeforeCaret(root, rangeFromOffsets(root, 1)).query).toBe('');
    });
  });
});
