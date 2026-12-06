<?php

namespace App\Services\Message;

/**
 * Builds the searchable plain text of a message (messages.search_text).
 */
final class MessageSearchText
{
    /**
     * @param  ?string  $html  the stored message HTML
     * @param  iterable<string>  $fileNames  names of its attachments
     * @param  ?array  $gif  the picker GIF ({ title, … })
     */
    public static function build(?string $html, iterable $fileNames = [], ?array $gif = null): string
    {
        $html = (string) $html;

        // Custom emoticons (and legacy images) count as their alt text, e.g. ":pepe:"
        $html = preg_replace('/<img\b[^>]*\balt="([^"]*)"[^>]*>/i', ' $1 ', $html) ?? $html;
        // Keep words apart where tags or line breaks separated them
        $html = preg_replace('/<(br|\/p|\/div|\/li|\/h[1-6])\b[^>]*>/i', ' ', $html) ?? $html;

        $parts = [html_entity_decode(strip_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8')];

        foreach ($fileNames as $name) {
            $parts[] = (string) $name;
        }

        if (! empty($gif['title'])) {
            $parts[] = (string) $gif['title'];
        }

        $text = trim(preg_replace('/\s+/u', ' ', implode(' ', $parts)) ?? '');

        // TEXT column limit (64 KB) with room for multi-byte characters
        return mb_substr($text, 0, 20000);
    }
}
