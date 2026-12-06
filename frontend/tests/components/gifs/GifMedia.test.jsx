import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import GifMedia from '../../../src/components/gifs/GifMedia';

describe('GifMedia', () => {
  it('plays the GIF as a muted looping video with a poster and its aspect ratio', () => {
    const { container } = render(<GifMedia src="https://static.klipy.com/a" poster="https://static.klipy.com/p" title="Hi" width={4} height={3} />);
    const video = container.querySelector('video');

    expect(video).toHaveAttribute('src', 'https://static.klipy.com/a');
    expect(video).toHaveAttribute('poster', 'https://static.klipy.com/p');
    expect(video.muted).toBe(true);
    expect(video.loop).toBe(true);
    expect(video).toHaveAttribute('aria-label', 'Hi');
    expect(video.style.aspectRatio).toBe('4 / 3');
  });

  it('falls back to an image for old .gif favourites', () => {
    const { container } = render(<GifMedia src="https://static.klipy.com/old.gif" title="Old" />);

    fireEvent.error(container.querySelector('video'));

    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('img')).toHaveAttribute('alt', 'Old');
  });
});
