<?php

namespace App\Services\Interfaces\Common;

interface IHtmlSanitizerService {

    /**
     * Keeps only inline formatting (bold, italic, underline, strike, sub/sup,
     * spans with color / background-color / font-size). Everything else is
     * removed: other tags are unwrapped, attributes and unsafe styles dropped.
     */
    public function sanitizeInline(string $html) : string;
}
