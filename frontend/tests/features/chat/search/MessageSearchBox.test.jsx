import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import MessageSearchBox from '../../../../src/features/chat/search/MessageSearchBox';

const MEMBERS = [{ id: 2, name: 'Leon' }, { id: 3, name: 'John Doe' }];

function Box({ onSearch = vi.fn(), onClear = vi.fn() }) {
  const [value, setValue] = useState('');
  return <MessageSearchBox members={MEMBERS} value={value} onChange={setValue} onSearch={onSearch} onClear={() => { setValue(''); onClear(); }} />;
}

describe('MessageSearchBox', () => {
  it('shows the search options on focus and completes a filter', async () => {
    render(<Box />);
    const input = screen.getByRole('combobox', { name: 'Search messages' });

    await userEvent.click(input);
    expect(screen.getByRole('listbox', { name: 'Search options' })).toBeInTheDocument();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(
      expect.arrayContaining([expect.stringContaining('from:'), expect.stringContaining('has:')]),
    );

    await userEvent.type(input, 'fr{Enter}');
    expect(input).toHaveValue('from:');

    await userEvent.type(input, 'jo{ArrowDown}{ArrowUp}{Enter}');
    expect(input).toHaveValue('from:"John Doe" ');
  });

  it('searches with Enter when nothing is being completed', async () => {
    const onSearch = vi.fn();
    render(<Box onSearch={onSearch} />);

    await userEvent.type(screen.getByRole('combobox'), 'resident evil {Enter}');

    expect(onSearch).toHaveBeenCalledWith('resident evil ');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('a word that is no filter is searched right away', async () => {
    const onSearch = vi.fn();
    render(<Box onSearch={onSearch} />);

    await userEvent.type(screen.getByRole('combobox'), 'zombie{Enter}');

    expect(onSearch).toHaveBeenCalledWith('zombie');
  });

  it('Escape closes the options, then clears; the x clears too', async () => {
    const onClear = vi.fn();
    render(<Box onClear={onClear} />);
    const input = screen.getByRole('combobox');

    await userEvent.type(input, 'h');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveValue('h');

    await userEvent.keyboard('{Escape}');
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue('');

    await userEvent.type(input, 'x ');
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onClear).toHaveBeenCalledTimes(2);
  });
});
