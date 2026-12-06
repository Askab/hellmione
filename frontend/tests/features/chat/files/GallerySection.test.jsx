import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import GallerySection from '../../../../src/features/chat/files/GallerySection';
import GroupFilesModal from '../../../../src/features/chat/files/GroupFilesModal';

const IMAGES = [
  { id: 1, cursor: 'c1', name: 'cat.png', ext: 'png', size: 10, url: '/api/files/1', uploaded_at: '2026-12-05T10:00:00Z', uploader: { id: 2, name: 'Leon' } },
  { id: 2, cursor: 'c2', name: 'dog.jpg', ext: 'jpg', size: 10, url: '/api/files/2', uploaded_at: '2026-12-04T10:00:00Z', uploader: null },
];

const filesHook = (state = {}) => {
  const calls = [];
  const loadMore = vi.fn();
  const useFiles = (groupId, filters) => {
    calls.push(filters);
    return { status: 'ready', files: IMAGES, hasMore: false, loadingMore: false, facets: { extensions: [], uploaders: [] }, loadMore, ...state };
  };
  return { useFiles, calls, loadMore };
};

describe('GallerySection', () => {
  it('asks only for images and shows them as a grid', () => {
    const { useFiles, calls } = filesHook();
    render(<GallerySection groupId={5} useFiles={useFiles} />);

    expect(calls[0]).toMatchObject({ kind: 'image', q: '', ext: '' });
    const grid = screen.getByRole('list', { name: 'Images' });
    expect(within(grid).getAllByRole('button')).toHaveLength(2);
    expect(within(grid).getByRole('button', { name: 'Open cat.png' })).toHaveFocus();
    expect(within(grid).getByRole('button', { name: 'Open cat.png' }).title).toContain('Leon');
  });

  it('opens the viewer and steps through the loaded images', async () => {
    const { useFiles } = filesHook();
    render(<GallerySection groupId={5} useFiles={useFiles} />);

    await userEvent.click(screen.getByRole('button', { name: 'Open dog.jpg' }));

    const viewer = screen.getByRole('dialog', { name: 'dog.jpg' });
    expect(within(viewer).getByText('2 / 2')).toBeInTheDocument();
    fireEvent.keyDown(viewer, { key: 'ArrowRight' });
    expect(screen.getByRole('dialog', { name: 'cat.png' })).toBeInTheDocument();
  });

  it('loads more images and tells when there are none', async () => {
    const more = filesHook({ hasMore: true });
    const { unmount } = render(<GallerySection groupId={5} useFiles={more.useFiles} />);
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }));
    expect(more.loadMore).toHaveBeenCalled();
    unmount();

    render(<GallerySection groupId={5} useFiles={filesHook({ files: [] }).useFiles} />);
    expect(screen.getByText('No images have been sent here yet.')).toBeInTheDocument();
  });

  it('Escape in the viewer closes only the viewer, not the Files window', async () => {
    const { useFiles } = filesHook();
    const onClose = vi.fn();
    render(<GroupFilesModal groupId={5} groupName="Storage" onClose={onClose} initialSection="gallery" useFiles={useFiles} />);

    await userEvent.click(screen.getByRole('button', { name: 'Open cat.png' }));
    fireEvent.keyDown(screen.getByRole('dialog', { name: 'cat.png' }), { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: 'cat.png' })).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: /gallery/i })).toBeInTheDocument();
  });
});
