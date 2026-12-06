import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FIXTURE_CUSTOM, fixtureIndex } from '../../../src/components/emoji/emojiFixture';
import RichTextEditor from '../../../src/components/editor/RichTextEditor';
import { rangeFromOffsets } from '../../../src/components/editor/selection';

vi.mock('../../../src/components/emoji/emojiData', async (importOriginal) => ({
  ...(await importOriginal()),
  loadEmojiData: () => Promise.resolve(fixtureIndex()),
}));

function renderEditor(props = {}) {
  const ref = createRef();
  const onChange = vi.fn();
  const onSubmit = vi.fn();
  render(<RichTextEditor ref={ref} label="Message" onChange={onChange} onSubmit={onSubmit} {...props} />);
  return { ref, onChange, onSubmit, input: screen.getByRole('textbox', { name: 'Message' }) };
}

// Select `text` inside the editor and let the component see the selection change
function selectText(input, text) {
  const start = input.textContent.indexOf(text);
  const range = rangeFromOffsets(input, start, start + text.length);
  const selection = window.getSelection();
  act(() => {
    input.focus();
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
  });
}

function placeCaret(input, offset) {
  act(() => {
    input.focus();
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(rangeFromOffsets(input, offset));
    document.dispatchEvent(new Event('selectionchange'));
  });
}

const button = (name) => screen.getByRole('button', { name });

describe('RichTextEditor', () => {
  it('loads the sanitized initial content', () => {
    const { input } = renderEditor({ initialHtml: '<b>hi</b><script>x</script>' });
    expect(input.innerHTML).toBe('<b>hi</b>');
  });

  it('disables formatting without a text selection', () => {
    const { input } = renderEditor({ initialHtml: 'hello' });

    expect(button('Bold')).toBeDisabled();
    expect(screen.getByLabelText('Font size')).toBeDisabled();
    expect(screen.getByLabelText('Text color')).toBeDisabled();

    placeCaret(input, 2);
    expect(button('Bold')).toBeDisabled();

    selectText(input, 'ell');
    expect(button('Bold')).toBeEnabled();
  });

  it('formats only the selected text and reports the change', async () => {
    const { input, onChange } = renderEditor({ initialHtml: 'hello world' });
    selectText(input, 'world');

    await userEvent.click(button('Bold'));

    expect(input.innerHTML).toBe('hello <b>world</b>');
    expect(onChange).toHaveBeenLastCalledWith('hello <b>world</b>');
    expect(button('Bold')).toHaveAttribute('aria-pressed', 'true');
  });

  it('toggles a format off again', async () => {
    const { input } = renderEditor({ initialHtml: '<i>hello</i>' });
    selectText(input, 'hello');
    expect(button('Italic')).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(button('Italic'));

    expect(input.innerHTML).toBe('hello');
  });

  it.each([
    ['Underline', 'u'],
    ['Strikethrough', 's'],
    ['Subscript', 'sub'],
    ['Superscript', 'sup'],
  ])('%s wraps the selection in <%s>', async (label, tag) => {
    const { input } = renderEditor({ initialHtml: 'abc' });
    selectText(input, 'b');

    await userEvent.click(button(label));

    expect(input.innerHTML).toBe(`a<${tag}>b</${tag}>c`);
  });

  it('sets font size (up to 22) and font family', async () => {
    const { input } = renderEditor({ initialHtml: 'abc' });
    const sizes = [...screen.getByLabelText('Font size').options].map((option) => option.value);
    expect(sizes.at(-1)).toBe('22px');

    selectText(input, 'b');
    fireEvent.change(screen.getByLabelText('Font size'), { target: { value: '18px' } });
    expect(input.innerHTML).toBe('a<span style="font-size: 18px;">b</span>c');

    selectText(input, 'b');
    fireEvent.change(screen.getByLabelText('Font'), { target: { value: 'Harry P' } });
    expect(input.innerHTML).toBe('a<span style="font-size: 18px; font-family: &quot;Harry P&quot;;">b</span>c');
  });

  it('removes the font size with the empty option', () => {
    const { input } = renderEditor({ initialHtml: '<span style="font-size: 18px;">abc</span>' });
    selectText(input, 'abc');

    fireEvent.change(screen.getByLabelText('Font size'), { target: { value: '' } });

    expect(input.innerHTML).toBe('abc');
  });

  it('applies text and background color when the picker closes', () => {
    const { input } = renderEditor({ initialHtml: 'abc' });
    selectText(input, 'a');

    fireEvent.change(screen.getByLabelText('Text color'), { target: { value: '#ff0000' } });
    selectText(input, 'c');
    fireEvent.change(screen.getByLabelText('Background color'), { target: { value: '#00ff00' } });

    expect(input.innerHTML).toBe(
      '<span style="color: rgb(255, 0, 0);">a</span>b<span style="background-color: rgb(0, 255, 0);">c</span>',
    );
  });

  it('applies to the last selection when the color input took the focus', () => {
    const { input } = renderEditor({ initialHtml: 'abc' });
    selectText(input, 'b');

    // Opening the picker moves focus and the document selection away from the editor
    act(() => {
      window.getSelection().removeAllRanges();
      screen.getByLabelText('Text color').focus();
    });
    fireEvent.change(screen.getByLabelText('Text color'), { target: { value: '#0000ff' } });

    expect(input.innerHTML).toBe('a<span style="color: rgb(0, 0, 255);">b</span>c');
  });

  it('clears formatting of the selection', async () => {
    const { input } = renderEditor({ initialHtml: '<b><span style="color: red;">abc</span></b>' });
    selectText(input, 'abc');

    await userEvent.click(button('Clear formatting'));

    expect(input.innerHTML).toBe('abc');
  });

  it('uses Ctrl+B only with a selection', () => {
    const { input } = renderEditor({ initialHtml: 'abc' });

    placeCaret(input, 1);
    fireEvent.keyDown(input, { key: 'b', ctrlKey: true });
    expect(input.innerHTML).toBe('abc');

    selectText(input, 'abc');
    fireEvent.keyDown(input, { key: 'b', ctrlKey: true });
    expect(input.innerHTML).toBe('<b>abc</b>');
  });

  it('undoes and redoes formatting', async () => {
    const { input } = renderEditor({ initialHtml: 'abc' });
    selectText(input, 'abc');
    await userEvent.click(button('Bold'));

    fireEvent.keyDown(input, { key: 'z', ctrlKey: true });
    expect(input.innerHTML).toBe('abc');

    fireEvent.keyDown(input, { key: 'y', ctrlKey: true });
    expect(input.innerHTML).toBe('<b>abc</b>');
  });

  it('blocks the browser\'s own formatting commands', () => {
    const { input } = renderEditor({ initialHtml: 'abc' });
    const event = new InputEvent('beforeinput', { inputType: 'formatBold', cancelable: true });

    input.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it('types after a formatted run as plain text', () => {
    const { input } = renderEditor({ initialHtml: '<b>bold</b>' });
    placeCaret(input, 4);

    const event = new InputEvent('beforeinput', { inputType: 'insertText', data: 'x', cancelable: true });
    act(() => {
      input.dispatchEvent(event);
    });

    expect(event.defaultPrevented).toBe(true);
    expect(input.innerHTML).toBe('<b>bold</b>x');
  });

  it('pastes plain text only', () => {
    const { input, onChange } = renderEditor({ initialHtml: '', multiline: true });
    placeCaret(input, 0);

    fireEvent.paste(input, {
      clipboardData: { getData: (type) => (type === 'text/plain' ? 'one\ntwo' : '<b>one</b>') },
    });

    expect(input.innerHTML).toBe('one<br>two');
    expect(onChange).toHaveBeenLastCalledWith('one<br>two');
  });

  it('submits on Enter and adds a line on Shift+Enter in multiline mode', () => {
    const { input, onSubmit } = renderEditor({ initialHtml: 'ab', multiline: true });
    placeCaret(input, 1);

    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    expect(input.innerHTML).toBe('a<br>b');
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('never adds line breaks in single-line mode', () => {
    const { input } = renderEditor({ initialHtml: 'ab' });
    placeCaret(input, 1);

    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });

    expect(input.innerHTML).toBe('ab');
  });

  it('exposes content through the ref', () => {
    const { ref, input, onChange } = renderEditor({ initialHtml: '<i>x</i><br>' });

    expect(ref.current.getHtml()).toBe('<i>x</i>');
    expect(ref.current.isEmpty()).toBe(false);

    act(() => ref.current.clear());

    expect(input).toBeEmptyDOMElement();
    expect(ref.current.isEmpty()).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('shows the placeholder only while empty', () => {
    const { input } = renderEditor({ placeholder: 'Type here' });

    expect(input).toHaveClass('is-empty');
    expect(input).toHaveAttribute('data-placeholder', 'Type here');
  });

  // ── Emoji ───────────────────────────────────────────────────────────────

  describe('emoji', () => {
    afterEach(() => window.localStorage.clear());

    // Focus loads the emoji data; wait for it
    async function focusEditor(input) {
      await act(async () => {
        fireEvent.focus(input);
        await Promise.resolve();
      });
    }

    function typeAtCaret(input, text) {
      // Put text into the caret's text node like the browser would, then notify the editor
      act(() => {
        const range = window.getSelection().getRangeAt(0);
        range.insertNode(document.createTextNode(text));
        input.normalize();
        const end = input.textContent.length;
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(rangeFromOffsets(input, end));
        fireEvent.input(input);
      });
    }

    it('has no emoji button unless enabled', () => {
      renderEditor();
      expect(screen.queryByRole('button', { name: 'Emoji' })).not.toBeInTheDocument();
    });

    it('inserts a custom emoticon from the picker at the caret', async () => {
      const { input, onChange } = renderEditor({ initialHtml: 'ab', multiline: true, emoji: true, customEmojis: FIXTURE_CUSTOM });
      placeCaret(input, 1);

      await userEvent.click(button('Emoji'));
      await userEvent.click(await screen.findByRole('button', { name: ':trollface:' }));

      expect(input.innerHTML).toBe('a<img src="/api/files/2" alt=":trollface:" class="custom-emoticon">b');
      expect(onChange).toHaveBeenLastCalledWith('a<img src="/api/files/2" alt=":trollface:" class="custom-emoticon">b');
      expect(screen.queryByRole('dialog', { name: 'Emoji picker' })).not.toBeInTheDocument();
    });

    it('inserts unicode emoji in the saved skin tone', async () => {
      window.localStorage.setItem('hellmione.emoji.skinTone', '5');
      const { input } = renderEditor({ emoji: true });
      placeCaret(input, 0);

      await userEvent.click(button('Emoji'));
      await userEvent.click(await screen.findByRole('button', { name: ':thumbsup:' }));

      expect(input.textContent).toBe('👍🏿');
    });

    it('suggests emoji after a colon and two characters', async () => {
      const { input } = renderEditor({ emoji: true, customEmojis: FIXTURE_CUSTOM });
      await focusEditor(input);
      placeCaret(input, 0);

      typeAtCaret(input, ':jo');

      const list = screen.getByRole('listbox', { name: 'Emoji suggestions' });
      expect(within(list).getAllByRole('option').map((option) => option.textContent)).toEqual([':joy:', '😂:joy:']);
      expect(input).toHaveAttribute('aria-activedescendant', `${input.id}-emoji-option-0`);
    });

    it('chooses a suggestion with the arrow keys and Enter, without submitting', async () => {
      const { input, onSubmit } = renderEditor({ emoji: true, customEmojis: FIXTURE_CUSTOM, multiline: true });
      await focusEditor(input);
      placeCaret(input, 0);
      typeAtCaret(input, 'hi :jo');

      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter' });

      expect(input.innerHTML).toBe('hi 😂');
      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('closes suggestions with Escape before anything else handles it', async () => {
      const onKeyDown = vi.fn();
      const { input } = renderEditor({ emoji: true, onKeyDown });
      await focusEditor(input);
      placeCaret(input, 0);
      typeAtCaret(input, ':ca');

      fireEvent.keyDown(input, { key: 'Escape' });

      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(onKeyDown).not.toHaveBeenCalled();
    });

    it('turns a complete :code: into an emoji when the closing colon is typed', async () => {
      const { input } = renderEditor({ emoji: true, customEmojis: FIXTURE_CUSTOM });
      await focusEditor(input);
      placeCaret(input, 0);
      typeAtCaret(input, 'lol :trollface');

      const event = new InputEvent('beforeinput', { inputType: 'insertText', data: ':', cancelable: true });
      act(() => {
        input.dispatchEvent(event);
      });

      expect(event.defaultPrevented).toBe(true);
      expect(input.innerHTML).toBe('lol <img src="/api/files/2" alt=":trollface:" class="custom-emoticon">');
    });

    it('leaves unknown :codes: as text', async () => {
      const { input } = renderEditor({ emoji: true });
      await focusEditor(input);
      placeCaret(input, 0);
      typeAtCaret(input, ':nope');

      const event = new InputEvent('beforeinput', { inputType: 'insertText', data: ':', cancelable: true });
      act(() => {
        input.dispatchEvent(event);
      });

      expect(event.defaultPrevented).toBe(false);
    });

    it('counts emoticon-only content as not empty', async () => {
      const { ref } = renderEditor({ emoji: true, initialHtml: '<img src="/api/files/2" alt=":x:" class="custom-emoticon">' });
      expect(ref.current.isEmpty()).toBe(false);
      expect(ref.current.getHtml()).toBe('<img src="/api/files/2" alt=":x:" class="custom-emoticon">');
    });
  });
});
