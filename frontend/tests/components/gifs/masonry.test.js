import { describe, expect, it } from 'vitest';
import { masonryColumns } from '../../../src/components/gifs/masonry';
import { gif } from './fixtures';

describe('masonryColumns', () => {
  it('puts each GIF in the shortest column and keeps reading order indexes', () => {
    const tall = gif(1, { width: 1, height: 3 });
    const columns = masonryColumns([tall, gif(2), gif(3), gif(4)]);

    expect(columns.map((column) => column.map(({ index }) => index))).toEqual([[0], [1, 2, 3]]);
  });

  it('treats GIFs without a size as squares', () => {
    const columns = masonryColumns([gif(1, { width: 0, height: 0 }), gif(2, { width: 0, height: 0 }), gif(3)]);
    expect(columns.map((column) => column.length)).toEqual([2, 1]);
  });
});
