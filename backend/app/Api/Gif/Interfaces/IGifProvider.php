<?php

namespace App\Api\Gif\Interfaces;

/**
 * A GIF service (Klipy, Tenor). Results are normalized pages:
 * ['items' => [['id', 'title', 'url', 'preview_url', 'poster_url', 'width', 'height'], …], 'has_next' => bool]
 * – `url` is the video shown in messages, `preview_url` a small video for the picker.
 */
interface IGifProvider
{
    public function trending(int $page = 1, ?int $perPage = null): array;

    public function search(string $query, int $page = 1, ?int $perPage = null): array;
}
