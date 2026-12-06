import { afterEach, describe, expect, it, vi } from 'vitest';
import { badgeLabel, setFaviconBadge } from '../../../src/features/notifications/faviconBadge';

function fakeContext() {
  const calls = [];
  const record = (name) => (...args) => calls.push([name, ...args]);
  return {
    calls,
    drawImage: record('drawImage'),
    beginPath: record('beginPath'),
    roundRect: record('roundRect'),
    arc: record('arc'),
    fill: record('fill'),
    stroke: record('stroke'),
    fillText: record('fillText'),
  };
}

// The real document for the <link>s, a fake canvas (jsdom has none)
function setup({ context = fakeContext() } = {}) {
  document.head.innerHTML = '<link rel="icon" href="/favicon-32x32.png"><link rel="shortcut icon" href="/favicon.ico">';
  const canvas = { getContext: () => context, toDataURL: () => 'data:image/png;badge' };
  const doc = { querySelectorAll: (selector) => document.querySelectorAll(selector), createElement: () => canvas };
  const loadImage = vi.fn(async () => 'image');
  return { doc, context, loadImage, hrefs: () => [...document.querySelectorAll('link')].map((link) => link.getAttribute('href')) };
}

describe('faviconBadge', () => {
  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('labels counts over 99 as 99+', () => {
    expect(badgeLabel(7)).toBe('7');
    expect(badgeLabel(99)).toBe('99');
    expect(badgeLabel(100)).toBe('99+');
  });

  it('draws the count onto the original icon', async () => {
    const { doc, context, loadImage, hrefs } = setup();

    await setFaviconBadge({ count: 3, dot: false }, { doc, loadImage });

    expect(loadImage).toHaveBeenCalledWith('/favicon-32x32.png');
    expect(context.calls).toContainEqual(['drawImage', 'image', 0, 0, 32, 32]);
    expect(context.calls.find(([name]) => name === 'fillText')[1]).toBe('3');
    expect(hrefs()).toEqual(['data:image/png;badge', 'data:image/png;badge']);
  });

  it('draws a dot without a number', async () => {
    const { doc, context, loadImage } = setup();

    await setFaviconBadge({ count: 0, dot: true }, { doc, loadImage });

    expect(context.calls.some(([name]) => name === 'arc')).toBe(true);
    expect(context.calls.some(([name]) => name === 'fillText')).toBe(false);
  });

  it('puts the original icons back when nothing is unread', async () => {
    const { doc, loadImage, hrefs } = setup();
    await setFaviconBadge({ count: 5, dot: false }, { doc, loadImage });

    await setFaviconBadge({ count: 0, dot: false }, { doc, loadImage });

    expect(hrefs()).toEqual(['/favicon-32x32.png', '/favicon.ico']);
  });

  it('still draws the badge when the icon can not be loaded', async () => {
    const { doc, context, hrefs } = setup();

    await setFaviconBadge({ count: 2, dot: false }, { doc, loadImage: vi.fn().mockRejectedValue(new Error('404')) });

    expect(context.calls.some(([name]) => name === 'drawImage')).toBe(false);
    expect(hrefs()[0]).toBe('data:image/png;badge');
  });

  it('leaves the icons alone without a canvas', async () => {
    const { doc, loadImage, hrefs } = setup({ context: null });

    await setFaviconBadge({ count: 2, dot: false }, { doc, loadImage });

    expect(hrefs()).toEqual(['/favicon-32x32.png', '/favicon.ico']);
  });
});
