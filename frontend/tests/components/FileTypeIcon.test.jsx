import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import FileTypeIcon from '../../src/components/FileTypeIcon';
import { fileTypeGroup } from '../../src/components/fileTypes';

describe('FileTypeIcon', () => {
  it('groups extensions by colour', () => {
    expect(fileTypeGroup('PDF')).toBe('pdf');
    expect(fileTypeGroup('docx')).toBe('doc');
    expect(fileTypeGroup('xlsx')).toBe('sheet');
    expect(fileTypeGroup('zip')).toBe('archive');
    expect(fileTypeGroup('jpg')).toBe('image');
    expect(fileTypeGroup('mp3')).toBe('audio');
    expect(fileTypeGroup('php')).toBe('code');
    expect(fileTypeGroup()).toBe('code');
  });

  it('shows the extension on a coloured band, hidden from screen readers', () => {
    const { container } = render(<FileTypeIcon ext="docx" size={40} />);
    const icon = container.firstChild;

    expect(icon).toHaveClass('file-type-icon--doc');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveTextContent('DOCX');
    expect(icon.style.getPropertyValue('--size')).toBe('40px');
  });
});
