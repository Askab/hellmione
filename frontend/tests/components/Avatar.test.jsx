import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Avatar from '../../src/components/Avatar';

const user = { name: 'santy', avatar_url: '/api/files/18', border: { url: '/api/files/10' } };

describe('Avatar', () => {
  it('shows the picture and the border', () => {
    const { container } = render(<Avatar user={user} />);

    expect(container.querySelector('.avatar__image')).toHaveAttribute('src', '/api/files/18');
    expect(container.querySelector('.avatar__border')).toHaveAttribute('src', '/api/files/10');
  });

  it('falls back to the initial when the picture is missing or fails to load', () => {
    const { container, rerender } = render(<Avatar user={{ ...user, avatar_url: null }} />);
    expect(container.querySelector('.avatar__fallback')).toHaveTextContent('S');

    rerender(<Avatar user={user} />);
    fireEvent.error(container.querySelector('.avatar__image'));
    expect(container.querySelector('.avatar__fallback')).toHaveTextContent('S');
  });

  it('hides a border that fails to load', () => {
    const { container } = render(<Avatar user={user} />);

    fireEvent.error(container.querySelector('.avatar__border'));

    expect(container.querySelector('.avatar__border')).toBeNull();
  });

  it('uses the border override, including "no border"', () => {
    const { container, rerender } = render(<Avatar user={user} borderUrl="/api/files/11" />);
    expect(container.querySelector('.avatar__border')).toHaveAttribute('src', '/api/files/11');

    rerender(<Avatar user={user} borderUrl={null} />);
    expect(container.querySelector('.avatar__border')).toBeNull();
  });
});
