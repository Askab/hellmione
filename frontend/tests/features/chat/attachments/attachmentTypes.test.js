import { describe, expect, it } from 'vitest';
import { attachmentProblem, extensionOf, formatBytes, formatDuration, kindOf, MAX_FILE_BYTES, nameForPastedFile } from '../../../../src/features/chat/attachments/attachmentTypes';

describe('attachmentTypes', () => {
  it('tells the kind of a file from its extension', () => {
    expect(kindOf('PNG')).toBe('image');
    expect(kindOf('webm')).toBe('video');
    expect(kindOf('mp3')).toBe('audio');
    expect(kindOf('php')).toBe('text');
    expect(kindOf('log')).toBe('text');
    expect(kindOf('zip')).toBe('file');
    expect(kindOf(undefined)).toBe('file');
  });

  it('reads extensions', () => {
    expect(extensionOf('my.report.PDF')).toBe('pdf');
    expect(extensionOf('Makefile')).toBe('');
    expect(extensionOf('.env')).toBe('');
  });

  it('formats sizes and durations', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1500)).toBe('1.5 KB');
    expect(formatBytes(25_000_000)).toBe('25 MB');
    expect(formatBytes(undefined)).toBe('');
    expect(formatDuration(75.4)).toBe('1:15');
    expect(formatDuration(NaN)).toBe('0:00');
  });

  it('refuses unknown types and files over the limit', () => {
    expect(attachmentProblem({ name: 'a.exe', size: 1 })).toMatch(/can't be sent/);
    expect(attachmentProblem({ name: 'a.zip', size: MAX_FILE_BYTES + 1 })).toMatch(/larger than 200 MB/);
    expect(attachmentProblem({ name: 'a.ts', size: 10 })).toBe('');
  });

  it('names pasted screenshots uniquely', () => {
    const now = new Date('2026-12-06T10:20:30Z');
    expect(nameForPastedFile({ name: 'image.png' }, now)).toBe('pasted-20261206102030.png');
    expect(nameForPastedFile({ name: 'cat.jpg' }, now)).toBe('cat.jpg');
  });
});
