<?php

namespace App\Enums;

/**
 * How the SPA shows a file (image grid, video/audio player, text/code preview, file card)
 * and how the API serves it.
 */
enum FileKindEnum: string
{
    case IMAGE = 'image';

    case VIDEO = 'video';

    case AUDIO = 'audio';

    case TEXT = 'text';

    case FILE = 'file';

    private const IMAGES = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'];

    private const VIDEOS = ['mp4', 'webm'];

    private const AUDIOS = ['mp3', 'ogg', 'wav', 'm4a', 'flac'];

    public static function fromExtension(?string $extension): self
    {
        $extension = strtolower((string) $extension);

        return match (true) {
            in_array($extension, self::IMAGES, true) => self::IMAGE,
            in_array($extension, self::VIDEOS, true) => self::VIDEO,
            in_array($extension, self::AUDIOS, true) => self::AUDIO,
            in_array($extension, (array) config('file.text_extensions', []), true) => self::TEXT,
            default => self::FILE,
        };
    }

    /**
     * The extensions of a kind (FILE: everything else, so it has no list of its own).
     */
    public function extensions(): array
    {
        return match ($this) {
            self::IMAGE => self::IMAGES,
            self::VIDEO => self::VIDEOS,
            self::AUDIO => self::AUDIOS,
            self::TEXT => (array) config('file.text_extensions', []),
            self::FILE => [],
        };
    }

    /**
     * Shown in the browser (img/video/audio/text preview) instead of downloaded when opened.
     * SVG is downloaded: opened directly it could run scripts (in <img> it can't).
     */
    public function opensInline(string $extension): bool
    {
        return $this !== self::FILE && strtolower($extension) !== 'svg';
    }
}
