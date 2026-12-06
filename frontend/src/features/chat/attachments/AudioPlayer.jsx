import { useRef, useState } from 'react';
import { DownloadIcon, PauseIcon, PlayIcon, VolumeIcon } from '../../../components/icons';
import { downloadUrl } from '../../../api/attachments';
import { formatBytes, formatDuration } from './attachmentTypes';

// Small Discord-like audio player: play/pause, seek bar, time, volume, download
export default function AudioPlayer({ file }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play()?.catch?.(() => setPlaying(false));
    else audio.pause();
  };

  return (
    <div className="audio-player">
      <div className="audio-player__head">
        <span className="audio-player__name" title={file.name}>{file.name}</span>
        <span className="audio-player__size">{formatBytes(file.size)}</span>
        <a className="attachment__icon-button" href={downloadUrl(file.url)} aria-label={`Download ${file.name}`} title="Download">
          <DownloadIcon size={18} />
        </a>
      </div>
      <div className="audio-player__controls">
        <button type="button" className="audio-player__play" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
        </button>
        <span className="audio-player__time">{formatDuration(time)} / {formatDuration(duration)}</span>
        <input
          type="range"
          className="audio-player__seek"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(time, duration || 0)}
          aria-label="Seek"
          onChange={(event) => {
            const next = Number(event.target.value);
            if (audioRef.current) audioRef.current.currentTime = next;
            setTime(next);
          }}
        />
        <VolumeIcon size={16} />
        <input
          type="range"
          className="audio-player__volume"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          aria-label="Volume"
          onChange={(event) => {
            const next = Number(event.target.value);
            if (audioRef.current) audioRef.current.volume = next;
            setVolume(next);
          }}
        />
      </div>
      <audio
        ref={audioRef}
        src={file.url}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
      />
    </div>
  );
}
