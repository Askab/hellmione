<?php

namespace App\Services\Message;

use DOMDocument;
use DOMXPath;

/**
 * Reads the mention chips of a (sanitized) message: which users are named, and whether
 *
 * @everyone / @here is used.
 */
final class MentionExtractor
{
    /**
     * @return array{user_ids: int[], everyone: bool, here: bool}
     */
    public static function extract(?string $html): array
    {
        $result = ['user_ids' => [], 'everyone' => false, 'here' => false];

        if ($html === null || ! str_contains($html, 'mention')) {
            return $result;
        }

        $document = new DOMDocument;
        $previous = libxml_use_internal_errors(true);
        $document->loadHTML('<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>'.$html.'</body></html>', LIBXML_NONET);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        foreach ((new DOMXPath($document))->query('//span[@class="mention"]') as $chip) {
            match ($chip->getAttribute('data-mention')) {
                'user' => $result['user_ids'][] = (int) $chip->getAttribute('data-user-id'),
                'everyone' => $result['everyone'] = true,
                'here' => $result['here'] = true,
                default => null,
            };
        }

        $result['user_ids'] = array_values(array_unique(array_filter($result['user_ids'])));

        return $result;
    }
}
