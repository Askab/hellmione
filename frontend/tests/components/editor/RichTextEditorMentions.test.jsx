import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import RichTextEditor from '../../../src/components/editor/RichTextEditor';
import { messageToEditorHtml } from '../../../src/components/editor/editorHtml';
import { getOffsets, rangeFromOffsets } from '../../../src/components/editor/selection';

const MEMBERS = [
  { id: 2, name: 'Leon', html_name: 'Leon', avatar_url: null },
  { id: 3, name: 'Ada', html_name: 'Ada', avatar_url: null },
];

function renderEditor({ groupChat = true, initialHtml = '' } = {}) {
  const ref = createRef();
  const onChange = vi.fn();
  render(
    <RichTextEditor ref={ref} label="Message" multiline onChange={onChange} onSubmit={vi.fn()} mentions={{ members: MEMBERS, groupChat }} initialHtml={initialHtml} />,
  );
  return { ref, onChange, input: screen.getByRole('textbox', { name: 'Message' }) };
}

// Types at the end like the browser would, then notifies the editor
function typeAtEnd(input, text) {
  act(() => {
    input.focus();
    input.appendChild(document.createTextNode(text));
    input.normalize();
    const end = getOffsets(input, (() => { const r = document.createRange(); r.selectNodeContents(input); r.collapse(false); return r; })()).start;
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(rangeFromOffsets(input, end));
    fireEvent.input(input);
  });
}

describe('RichTextEditor mentions', () => {
  it('suggests members and the general mentions after "@"', () => {
    const { input } = renderEditor();

    typeAtEnd(input, 'hi @');

    const list = screen.getByRole('listbox', { name: 'Mention suggestions' });
    expect(within(list).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'AAda', 'LLeon',
      expect.stringContaining('@everyone'), expect.stringContaining('@here'), expect.stringContaining('@game'), expect.stringContaining('@time'),
    ]);
  });

  it('inserts the chosen member as a chip, saved without editor markers', () => {
    const { input, ref } = renderEditor();

    typeAtEnd(input, 'hi @le');
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(input.querySelector('.mention')).toHaveAttribute('contenteditable', 'false');
    expect(ref.current.getHtml()).toBe('hi <span class="mention" data-mention="user" data-user-id="2">@Leon</span>');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('chooses @everyone with the arrow keys', () => {
    const { input, ref } = renderEditor();

    typeAtEnd(input, '@e');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Tab' });

    expect(ref.current.getHtml()).toBe('<span class="mention" data-mention="everyone">@everyone</span>');
  });

  it('has no @everyone / @here in private chats', () => {
    const { input } = renderEditor({ groupChat: false });

    typeAtEnd(input, '@');

    expect(screen.queryByText('@everyone')).not.toBeInTheDocument();
    expect(screen.getByText('@time')).toBeInTheDocument();
  });

  it('asks for the game name, then inserts a game chip', async () => {
    const { input, ref } = renderEditor();

    typeAtEnd(input, '@ga');
    fireEvent.keyDown(input, { key: 'Enter' });
    const form = screen.getByRole('form', { name: 'Mention a game' });
    await userEvent.type(within(form).getByRole('textbox'), 'Resident Evil 4{Enter}');

    expect(ref.current.getHtml()).toBe('<span class="game-mention">🎮 Resident Evil 4</span>');
  });

  it('asks for the time and its format, then inserts a time chip', async () => {
    const { input, ref } = renderEditor();

    typeAtEnd(input, '@ti');
    fireEvent.keyDown(input, { key: 'Enter' });
    const form = screen.getByRole('form', { name: 'Insert a time' });
    fireEvent.change(form.querySelector('input[type="datetime-local"]'), { target: { value: '2026-12-24T18:00' } });
    await userEvent.selectOptions(within(form).getByRole('combobox'), 'R');
    expect(within(form).getByText(/^Preview:/)).toBeInTheDocument();
    await userEvent.click(within(form).getByRole('button', { name: 'Insert' }));

    const seconds = Math.round(new Date('2026-12-24T18:00').getTime() / 1000);
    expect(ref.current.getHtml()).toMatch(new RegExp(`^<span class="timestamp" data-time="${seconds}" data-format="R">[^<]+</span>$`));
  });

  it('cancels the time form with Escape, keeping the typed text', async () => {
    const { input } = renderEditor();

    typeAtEnd(input, '@ti');
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.keyDown(screen.getByRole('form', { name: 'Insert a time' }), { key: 'Escape' });

    expect(screen.queryByRole('form')).not.toBeInTheDocument();
    expect(input.textContent).toBe('@ti');
  });

  it('keeps chips when an older message is edited', () => {
    const stored = '<p>hi <span class="mention" data-mention="user" data-user-id="2">@Leon</span></p>';
    const { input, ref } = renderEditor({ initialHtml: messageToEditorHtml(stored) });

    expect(input.querySelector('.mention')).toHaveAttribute('data-atom');
    expect(ref.current.getHtml()).toBe('hi <span class="mention" data-mention="user" data-user-id="2">@Leon</span>');
  });

  it('is no nested <form>: inside a form, Enter and Insert do not submit that form', async () => {
    const onSubmitForm = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={onSubmitForm}>
        <RichTextEditor label="Composer" multiline onSubmit={vi.fn()} mentions={{ members: MEMBERS, groupChat: true }} />
      </form>,
    );
    const input = screen.getByRole('textbox', { name: 'Composer' });

    typeAtEnd(input, '@ga');
    fireEvent.keyDown(input, { key: 'Enter' });
    const form = screen.getByRole('form', { name: 'Mention a game' });
    expect(form.tagName).not.toBe('FORM');
    await userEvent.type(within(form).getByRole('textbox'), 'Grand Theft Auto{Enter}');

    expect(onSubmitForm).not.toHaveBeenCalled();
    expect(input.querySelector('.game-mention')).toHaveTextContent('🎮 Grand Theft Auto');
  });
});
