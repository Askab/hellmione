import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import NameEditor from './NameEditor';

describe('NameEditor', () => {
  beforeEach(() => {
    // jsdom has no editing commands
    document.execCommand = vi.fn(() => true);
  });

  afterEach(() => {
    delete document.execCommand;
  });

  function renderEditor(initialHtml = '<b>Santy</b>') {
    const onChange = vi.fn();
    render(
      <>
        <span id="label">Name</span>
        <NameEditor id="name" labelledBy="label" initialHtml={initialHtml} onChange={onChange} />
      </>,
    );
    return { onChange, editor: screen.getByRole('textbox', { name: 'Name' }) };
  }

  it('shows the sanitized initial name', () => {
    const { editor } = renderEditor('<b>Santy</b><img src=x onerror=alert(1)>');

    expect(editor.innerHTML).toBe('<b>Santy</b>');
  });

  it('reports typed changes', () => {
    const { editor, onChange } = renderEditor('');

    editor.innerHTML = 'New name';
    fireEvent.input(editor);

    expect(onChange).toHaveBeenCalledWith('New name');
  });

  it.each([
    ['Bold', 'bold'],
    ['Italic', 'italic'],
    ['Underline', 'underline'],
    ['Strikethrough', 'strikeThrough'],
    ['Subscript', 'subscript'],
    ['Superscript', 'superscript'],
    ['Undo', 'undo'],
    ['Redo', 'redo'],
  ])('%s runs the %s command', async (label, command) => {
    const { onChange } = renderEditor();

    await userEvent.click(screen.getByRole('button', { name: label }));

    expect(document.execCommand).toHaveBeenCalledWith(command, false, undefined);
    expect(onChange).toHaveBeenCalled();
  });

  it('applies text and background colors', () => {
    renderEditor();

    fireEvent.change(screen.getByLabelText('Text color'), { target: { value: '#ff0000' } });
    fireEvent.change(screen.getByLabelText('Background color'), { target: { value: '#00ff00' } });

    expect(document.execCommand).toHaveBeenCalledWith('foreColor', false, '#ff0000');
    expect(document.execCommand).toHaveBeenCalledWith('hiliteColor', false, '#00ff00');
  });

  it('turns the font size marker into a pixel size', async () => {
    const { editor, onChange } = renderEditor('');
    // Simulate what the browser does for fontSize 7
    document.execCommand = vi.fn((command) => {
      if (command === 'fontSize') editor.innerHTML = '<font size="7">Big</font>';
      return true;
    });

    await userEvent.selectOptions(screen.getByLabelText('Font size'), '20px');

    expect(editor.innerHTML).toBe('<span style="font-size: 20px;">Big</span>');
    expect(onChange).toHaveBeenLastCalledWith('<span style="font-size: 20px;">Big</span>');
  });

  it('keeps the name on one line', () => {
    const { editor } = renderEditor();

    const event = fireEvent.keyDown(editor, { key: 'Enter' });

    expect(event).toBe(false);
  });
});
