<?php

namespace App\Validators\Emoji;

use Closure;

/**
 * A GIF sent by the SPA (picked from the API's results): used for favourites and for GIF
 * messages. Its media URLs must be https on a host of api.klipy.media_hosts, so no other URL
 * can be smuggled into a message as a "GIF".
 */
final class GifPayload
{
    public const FIELDS = ['id', 'title', 'url', 'preview_url', 'poster_url', 'width', 'height'];

    /**
     * Validation rules, optionally under a prefix (e.g. 'gif.').
     */
    public static function rules(string $prefix = '', bool $required = true): array
    {
        $media = ['string', 'max:2048', self::mediaUrl(...)];

        return [
            $prefix.'id' => [$required ? 'required' : 'required_with:'.rtrim($prefix, '.'), 'string', 'max:64', 'regex:/^[A-Za-z0-9_-]+$/'],
            $prefix.'title' => ['nullable', 'string', 'max:255'],
            $prefix.'url' => ['required_with:'.$prefix.'id', ...$media],
            $prefix.'preview_url' => ['required_with:'.$prefix.'id', ...$media],
            $prefix.'poster_url' => ['nullable', ...$media],
            $prefix.'width' => ['required_with:'.$prefix.'id', 'integer', 'min:1', 'max:4096'],
            $prefix.'height' => ['required_with:'.$prefix.'id', 'integer', 'min:1', 'max:4096'],
        ];
    }

    /**
     * Only the known fields, typed.
     */
    public static function only(array $gif): array
    {
        return [
            'id' => (string) $gif['id'],
            'title' => (string) ($gif['title'] ?? ''),
            'url' => $gif['url'],
            'preview_url' => $gif['preview_url'],
            'poster_url' => $gif['poster_url'] ?? null,
            'width' => (int) $gif['width'],
            'height' => (int) $gif['height'],
        ];
    }

    public static function isAllowedMediaUrl(mixed $value): bool
    {
        $parts = is_string($value) ? parse_url($value) : false;

        return is_array($parts)
            && ($parts['scheme'] ?? '') === 'https'
            && in_array(strtolower($parts['host'] ?? ''), (array) config('api.klipy.media_hosts', []), true)
            && ! isset($parts['user'])
            && ! isset($parts['port']);
    }

    private static function mediaUrl(string $attribute, mixed $value, Closure $fail): void
    {
        if (! self::isAllowedMediaUrl($value)) {
            $fail(__('validation.url', ['attribute' => $attribute]));
        }
    }
}
