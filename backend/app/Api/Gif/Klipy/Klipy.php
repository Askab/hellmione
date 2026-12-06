<?php

namespace App\Api\Gif\Klipy;

use App\Api\Gif\Interfaces\IGifProvider;
use App\Services\Interfaces\Common\IConfigService;
use Illuminate\Support\Facades\Http;

/**
 * Klipy GIF API. The URLs come from config (api.klipy.*-url) with {placeholders}
 * (app_key, per_page, locale, q, page) filled by Http::withUrlParameters().
 */
class Klipy implements IGifProvider
{
    public function __construct(
        protected IConfigService $config
    ) {}

    public function trending(int $page = 1, ?int $perPage = null): array
    {
        return $this->fetch('api.klipy.trending-url', $page, $perPage);
    }

    public function search(string $query, int $page = 1, ?int $perPage = null): array
    {
        return $this->fetch('api.klipy.search-url', $page, $perPage, ['q' => $query]);
    }

    protected function fetch(string $urlKey, int $page, ?int $perPage, array $extra = []): array
    {
        $url = (string) $this->config->getConfigValue($urlKey);

        // Older configured URLs have no {page}: add it
        if (! str_contains($url, '{page}')) {
            $url .= (str_contains($url, '?') ? '&' : '?').'page={page}';
        }

        $response = Http::withUrlParameters([
            'app_key' => $this->config->getConfigValue('api.klipy.app-key'),
            'per_page' => $perPage ?? $this->config->getConfigValue('api.klipy.limit'),
            'locale' => $this->config->getConfigValue('api.klipy.locale'),
            'page' => max(1, $page),
        ] + $extra)->timeout(10)->get($url);

        if (! $response->successful()) {
            return ['items' => [], 'has_next' => false];
        }

        $data = $response->json('data') ?? [];

        return [
            'items' => array_values(array_filter(array_map([self::class, 'normalize'], $data['data'] ?? []))),
            'has_next' => (bool) ($data['has_next'] ?? false),
        ];
    }

    /**
     * One Klipy item → our GIF shape (null for ads or items without videos).
     */
    public static function normalize(mixed $item): ?array
    {
        if (! is_array($item) || (($item['type'] ?? 'gif') !== 'gif')) {
            return null;
        }

        $pick = fn (string $size, string $format) => $item['file'][$size][$format] ?? null;
        $video = $pick('hd', 'mp4') ?? $pick('md', 'mp4');
        $preview = $pick('sm', 'mp4') ?? $pick('xs', 'mp4') ?? $video;
        $poster = $pick('sm', 'jpg') ?? $pick('hd', 'jpg');

        if (empty($video['url']) || empty($preview['url'])) {
            return null;
        }

        return [
            'id' => (string) $item['id'],
            'title' => mb_substr((string) ($item['title'] ?? ''), 0, 255),
            'url' => $video['url'],
            'preview_url' => $preview['url'],
            'poster_url' => $poster['url'] ?? null,
            'width' => (int) ($video['width'] ?? 0),
            'height' => (int) ($video['height'] ?? 0),
        ];
    }
}
