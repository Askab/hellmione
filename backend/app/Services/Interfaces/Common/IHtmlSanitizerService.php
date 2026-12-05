<?php

namespace App\Services\Interfaces\Common;

interface IHtmlSanitizerService {

    /**
     * Keeps only inline formatting (bold, italic, underline, strike, sub/sup,
     * spans with color / background-color / font-size). Everything else is
     * removed: other tags are unwrapped, attributes and unsafe styles dropped.
     */
    public function sanitizeInline(string $html) : string;

    /**
     * Message content: paragraphs, lists, quotes, code, tables, links (http/https/mailto,
     * opened in a new tab) and images (own files or http/https). Styles are limited to
     * colors, font size and font family.
     */
    public function sanitizeRich(string $html) : string;

    /**
     * New messages from the SPA editor: inline formatting, line breaks and links. Styles are
     * limited to config/formatting.php (colors, font size range, font families);
     * http(s) URLs in the text become links.
     */
    public function sanitizeMessage(string $html) : string;
}
