<?php

namespace App\Services\Message;

/**
 * Opaque paging cursor of the Files window: the sort value and the attachment link id of the
 * last row (keyset paging – new files can't shift or repeat rows like an offset would).
 */
final class GroupFileCursor
{
    public static function encode(mixed $sortValue, int $linkId): string
    {
        return rtrim(strtr(base64_encode(json_encode([(string) $sortValue, $linkId])), '+/', '-_'), '=');
    }

    /**
     * ['value' => string, 'id' => int], or null when the cursor is not one of ours.
     */
    public static function decode(?string $cursor): ?array
    {
        if ($cursor === null || $cursor === '') {
            return null;
        }

        $json = base64_decode(strtr($cursor, '-_', '+/'), true);
        $data = $json === false ? null : json_decode($json, true);

        if (! is_array($data) || count($data) !== 2 || ! is_string($data[0]) || ! is_int($data[1]) || $data[1] < 1) {
            return null;
        }

        return ['value' => $data[0], 'id' => $data[1]];
    }
}
