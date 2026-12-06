import { useState } from 'react';

// A GIF as Klipy serves it: a short looping video (much smaller than a .gif). GIFs saved by the
// old UI point at real .gif images: when the video can't play, it falls back to an <img>.
// Muted, no controls; paused (plays on hover) while the user prefers reduced motion.

function prefersReducedMotion() {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export default function GifMedia({ src, poster, title = '', className = '', width, height }) {
  const [asImage, setAsImage] = useState(false);
  const sized = width && height ? { aspectRatio: `${width} / ${height}` } : undefined;

  if (asImage) {
    return <img className={`gif-media ${className}`} src={src} alt={title} loading="lazy" style={sized} />;
  }

  const still = prefersReducedMotion();
  return (
    <video
      className={`gif-media ${className}`}
      src={src}
      poster={poster ?? undefined}
      autoPlay={!still}
      loop
      muted
      playsInline
      preload={still ? 'none' : 'auto'}
      aria-label={title}
      style={sized}
      onError={() => setAsImage(true)}
      onMouseEnter={still ? (event) => event.currentTarget.play?.()?.catch?.(() => {}) : undefined}
      onMouseLeave={still ? (event) => event.currentTarget.pause?.() : undefined}
    />
  );
}
