import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import GroupFilesModal from '../../../../src/features/chat/files/GroupFilesModal';

const FILES = [
  { id: 1, cursor: 11, name: 'report.pdf', ext: 'pdf', size: 1_500_000, url: '/api/files/1', uploaded_at: '2026-12-05T10:00:00Z', uploader: { id: 2, name: 'Leon' } },
  { id: 2, cursor: 10, name: 'app.js', ext: 'js', size: 900, url: '/api/files/2', uploaded_at: '2026-12-04T10:00:00Z', uploader: null },
];

function renderModal(state = {}) {
  const calls = [];
  const loadMore = vi.fn();
  const useFiles = (groupId, filters) => {
    calls.push(filters);
    return {
      status: 'ready',
      files: FILES,
      hasMore: false,
      loadingMore: false,
      facets: { extensions: ['js', 'pdf'], uploaders: [{ id: 2, name: 'Leon' }] },
      loadMore,
      ...state,
    };
  };
  const onClose = vi.fn();
  render(<GroupFilesModal groupId={5} groupName="Storage" onClose={onClose} useFiles={useFiles} />);
  return { calls, onClose, loadMore, lastFilters: () => calls.at(-1) };
}

describe('GroupFilesModal', () => {
  it('lists the files with type icon, size, date and uploader', () => {
    renderModal();

    const dialog = screen.getByRole('dialog', { name: /files/i });
    const rows = within(dialog).getAllByRole('row').slice(1);
    expect(within(rows[0]).getByRole('link', { name: 'report.pdf' })).toHaveAttribute('href', '/api/files/1?download=1');
    expect(rows[0]).toHaveTextContent('PDF');
    expect(rows[0]).toHaveTextContent('1.5 MB');
    expect(rows[0]).toHaveTextContent('Leon');
    expect(within(rows[0]).getByText((_, element) => element?.tagName === 'TIME')).toHaveAttribute('dateTime', '2026-12-05T10:00:00Z');
    expect(rows[1]).toHaveTextContent('Unknown');
    expect(screen.getByRole('searchbox', { name: 'Search files' })).toHaveFocus();
  });

  it('passes search and filters to the list and clears them', async () => {
    const { lastFilters } = renderModal();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search files' }), 'rep');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'pdf');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Uploaded by' }), 'Leon');
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-12-01' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-31' } });

    expect(lastFilters()).toEqual({ q: 'rep', ext: 'pdf', uploader_id: '2', from: '2026-12-01', to: '2026-12-31', sort: 'date', direction: 'desc' });

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(lastFilters()).toEqual({ q: '', ext: '', uploader_id: '', from: '', to: '', sort: 'date', direction: 'desc' });
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('sorts by the column headers: newest first by default, then flips', async () => {
    const { lastFilters } = renderModal();
    const header = (name) => screen.getByRole('columnheader', { name });

    expect(header('Uploaded')).toHaveAttribute('aria-sort', 'descending');
    expect(header('Name')).toHaveAttribute('aria-sort', 'none');

    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(lastFilters()).toMatchObject({ sort: 'name', direction: 'asc' });
    expect(header('Name')).toHaveAttribute('aria-sort', 'ascending');

    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(lastFilters()).toMatchObject({ sort: 'name', direction: 'desc' });

    await userEvent.click(screen.getByRole('button', { name: 'Size' }));
    expect(lastFilters()).toMatchObject({ sort: 'size', direction: 'desc' });

    await userEvent.click(screen.getByRole('button', { name: 'By' }));
    expect(lastFilters()).toMatchObject({ sort: 'uploader', direction: 'asc' });
  });

  it('keeps the order when the filters are cleared', async () => {
    const { lastFilters } = renderModal();
    await userEvent.click(screen.getByRole('button', { name: 'Size' }));
    await userEvent.type(screen.getByRole('searchbox'), 'x');

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(lastFilters()).toMatchObject({ q: '', sort: 'size', direction: 'desc' });
  });

  it('loads more on request', async () => {
    const { loadMore } = renderModal({ hasMore: true });

    await userEvent.click(screen.getByRole('button', { name: 'Load more' }));

    expect(loadMore).toHaveBeenCalled();
  });

  it('tells when there are no files, or none match', async () => {
    renderModal({ files: [] });
    expect(screen.getByText('No files have been sent here yet.')).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox'), 'x');
    expect(screen.getByText('No files match the filters.')).toBeInTheDocument();
  });

  it('shows loading and errors', () => {
    renderModal({ status: 'error', files: [] });
    expect(screen.getByRole('alert')).toHaveTextContent('could not be loaded');
  });

  it('closes with Escape, the close button or the backdrop', async () => {
    const { onClose } = renderModal();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.mouseDown(screen.getByRole('dialog').parentElement);

    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('has a sidebar with Files and Gallery', async () => {
    const { calls } = renderModal();
    const nav = screen.getByRole('navigation', { name: 'Files window sections' });

    expect(within(nav).getByRole('button', { name: 'Files' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { name: /^Files/ })).toBeInTheDocument();

    await userEvent.click(within(nav).getByRole('button', { name: 'Gallery' }));

    expect(within(nav).getByRole('button', { name: 'Gallery' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { name: /^Gallery/ })).toBeInTheDocument();
    expect(calls.at(-1)).toMatchObject({ kind: 'image', sort: 'date', direction: 'desc' });
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });
});
