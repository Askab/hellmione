import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AudioPlayer from '../../../../src/features/chat/attachments/AudioPlayer';
import MessageAttachments from '../../../../src/features/chat/attachments/MessageAttachments';
import TextPreview from '../../../../src/features/chat/attachments/TextPreview';

vi.mock('../../../../src/api/attachments', async (importOriginal) => ({
  ...(await importOriginal()),
  fetchTextPreview: vi.fn(async () => ({ text: 'hello', truncated: false })),
}));

const file = (id, name, kind, extra = {}) => ({
  id, name, kind, ext: name.split('.').pop(), size: 2048, mime: '', url: `/api/files/${id}`, ...extra,
});

describe('MessageAttachments', () => {
  it('shows images in a grid and opens the viewer with arrows, download and Escape', async () => {
    render(<MessageAttachments files={[file(1, 'a.png', 'image'), file(2, 'b.jpg', 'image')]} />);

    expect(screen.getByRole('list', { name: 'Images' })).toHaveClass('attachment-grid--2');
    await userEvent.click(screen.getByRole('button', { name: 'Open b.jpg' }));

    const viewer = screen.getByRole('dialog', { name: 'b.jpg' });
    expect(within(viewer).getByText('2 / 2')).toBeInTheDocument();
    expect(within(viewer).getByRole('link', { name: 'Download' })).toHaveAttribute('href', '/api/files/2?download=1');

    fireEvent.keyDown(viewer, { key: 'ArrowRight' });
    expect(screen.getByRole('dialog', { name: 'a.png' })).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('plays videos inline and shows other files as cards', () => {
    render(<MessageAttachments files={[file(3, 'clip.mp4', 'video'), file(4, 'report.pdf', 'file', { size: 1_500_000 })]} />);

    expect(screen.getByLabelText('clip.mp4')).toHaveAttribute('src', '/api/files/3');
    expect(screen.getByText('1.5 MB')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'report.pdf' })).toHaveAttribute('href', '/api/files/4?download=1');
  });

  it('lets the author delete an attachment', async () => {
    const onRemove = vi.fn();
    const files = [file(1, 'a.png', 'image'), file(4, 'report.pdf', 'file')];
    const { rerender } = render(<MessageAttachments files={files} onRemove={onRemove} />);

    await userEvent.click(screen.getByRole('button', { name: 'Delete report.pdf' }));
    expect(onRemove).toHaveBeenCalledWith(files[1]);

    rerender(<MessageAttachments files={files} />);
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
  });

  it('renders nothing without files', () => {
    const { container } = render(<MessageAttachments files={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('AudioPlayer', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function play() {
      Object.defineProperty(this, 'paused', { value: false, configurable: true });
      this.dispatchEvent(new Event('play'));
      return Promise.resolve();
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function pause() {
      Object.defineProperty(this, 'paused', { value: true, configurable: true });
      this.dispatchEvent(new Event('pause'));
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('plays, pauses, seeks and shows the time', async () => {
    const { container } = render(<AudioPlayer file={file(5, 'song.mp3', 'audio')} />);
    const audio = container.querySelector('audio');
    Object.defineProperty(audio, 'duration', { value: 125, configurable: true });
    fireEvent.loadedMetadata(audio);

    expect(screen.getByText('0:00 / 2:05')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('slider', { name: 'Seek' }), { target: { value: '61' } });
    expect(audio.currentTime).toBe(61);
    expect(screen.getByText('1:01 / 2:05')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '0.5' } });
    expect(audio.volume).toBe(0.5);

    await userEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Download song.mp3' })).toHaveAttribute('href', '/api/files/5?download=1');
  });
});

describe('TextPreview', () => {
  const code = Array.from({ length: 20 }, (_, index) => `line ${index + 1}`).join('\n');

  it('shows highlighted code, collapsed, and expands it', async () => {
    const load = vi.fn(async () => ({ text: code, truncated: false }));
    const highlight = vi.fn(async (text) => `<span class="hljs-keyword">${text.length}</span>`);
    render(<TextPreview file={file(6, 'app.js', 'text')} load={load} highlight={highlight} />);

    expect(screen.getByText('Loading preview…')).toBeInTheDocument();
    expect(await screen.findByText(String(code.length))).toHaveClass('hljs-keyword');
    expect(load).toHaveBeenCalledWith('/api/files/6');
    expect(highlight).toHaveBeenCalledWith(code, 'javascript');

    const toggle = screen.getByRole('button', { name: 'Expand (20 lines)' });
    await userEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Collapse' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('shows plain text as text (never as HTML)', async () => {
    const load = async () => ({ text: '<img src=x onerror=alert(1)>', truncated: false });
    const highlight = vi.fn(async () => null);
    const { container } = render(<TextPreview file={file(7, 'notes.txt', 'text')} load={load} highlight={highlight} />);

    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
    expect(highlight).toHaveBeenCalledWith(expect.any(String), null);
  });

  it('tells when only the beginning of a long file is shown', async () => {
    const load = async () => ({ text: code, truncated: true });
    render(<TextPreview file={file(8, 'big.log', 'text')} load={load} highlight={async () => null} />);

    await userEvent.click(await screen.findByRole('button', { name: /expand/i }));

    expect(screen.getByText(/Only the beginning is shown/)).toBeInTheDocument();
  });

  it('survives a failed download', async () => {
    render(<TextPreview file={file(9, 'gone.txt', 'text')} load={async () => { throw new Error('404'); }} highlight={async () => null} />);

    expect(await screen.findByText('No preview available.')).toBeInTheDocument();
  });

  it('uses the API preview by default', async () => {
    await act(async () => {
      render(<TextPreview file={file(10, 'a.txt', 'text')} highlight={async () => null} />);
    });
    expect(screen.getByText('hello')).toBeInTheDocument();
  });
});
