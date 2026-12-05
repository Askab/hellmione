import { useEffect, useRef } from 'react';

// Plays a MediaStream's video. Always muted: call audio is played by the AudioMixer
// (per-user volume, deafen), not by the video element.
export default function VideoView({ stream, mirrored = false, className = '', label, onClick }) {
  const ref = useRef(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return undefined;
    video.srcObject = stream ?? null;
    if (stream) video.play?.()?.catch?.(() => {});
    return () => {
      video.srcObject = null;
    };
  }, [stream]);

  return (
    <video
      ref={ref}
      className={`video-view${mirrored ? ' is-mirrored' : ''} ${className}`}
      autoPlay
      playsInline
      muted
      aria-label={label}
      onClick={onClick}
    />
  );
}
