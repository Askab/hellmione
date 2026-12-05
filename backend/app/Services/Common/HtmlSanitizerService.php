<?php

namespace App\Services\Common;

use App\Services\Interfaces\Common\IHtmlSanitizerService;
use DOMDocument;
use DOMElement;
use DOMNode;
use DOMXPath;

class HtmlSanitizerService implements IHtmlSanitizerService
{
    /**
     * Tags removed together with their content.
     */
    protected const DROPPED_TAGS = ['script', 'style', 'iframe', 'object', 'embed', 'template', 'noscript', 'svg', 'math', 'form', 'input', 'button', 'textarea', 'select'];

    /**
     * Inline formatting (user names).
     */
    protected const INLINE_TAGS = ['b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike', 'sub', 'sup', 'span', 'br'];

    /**
     * Message content written with the legacy CKEditor toolbar.
     */
    protected const RICH_TAGS = [
        'p', 'br', 'hr', 'b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike', 'sub', 'sup', 'code', 'pre',
        'span', 'mark', 'a', 'ul', 'ol', 'li', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'img',
    ];

    /**
     * Tags whose `style` attribute is kept (filtered by STYLE_RULES).
     */
    protected const STYLED_TAGS = ['span', 'mark', 'p'];

    protected const COLOR = '/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\)|[a-z]+)$/i';

    /**
     * Allowed CSS properties and the pattern their value must match.
     */
    protected const STYLE_RULES = [
        'color' => self::COLOR,
        'background-color' => self::COLOR,
        'font-size' => '/^(\d{1,3}(\.\d+)?(px|em|rem|%)|(x{1,3}-)?(small|large)|medium|tiny|big|huge)$/i',
        'font-family' => '/^[a-z0-9 ,\'"\-_]{1,120}$/i',
    ];

    /**
     * Images may only come from our own file endpoints or http(s) URLs.
     */
    protected const IMAGE_SOURCE = '#^(/file/preview/\d+|/api/files/\d+|https?://[^\s"\'<>]+)$#i';

    protected const LINK_TARGET = '#^(https?://|mailto:)[^\s"\'<>]+$#i';

    public function sanitizeInline(string $html): string
    {
        return $this->sanitize($html, self::INLINE_TAGS);
    }

    public function sanitizeRich(string $html): string
    {
        return $this->sanitize($html, self::RICH_TAGS);
    }

    protected function sanitize(string $html, array $allowedTags): string
    {
        if (trim($html) === '') {
            return '';
        }

        $document = new DOMDocument;

        // The meta tag makes DOMDocument read the input as UTF-8
        $previous = libxml_use_internal_errors(true);
        $document->loadHTML(
            '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><div id="sanitizer-root">'
                .$html.'</div></body></html>',
            LIBXML_NONET
        );
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $root = (new DOMXPath($document))->query('//div[@id="sanitizer-root"]')->item(0);

        if ($root === null) {
            return '';
        }

        $this->cleanChildren($root, $allowedTags);

        $result = '';

        foreach ($root->childNodes as $child) {
            $result .= $document->saveHTML($child);
        }

        return trim($result);
    }

    protected function cleanChildren(DOMNode $node, array $allowedTags): void
    {
        // Copy first: the list changes while nodes are replaced
        foreach (iterator_to_array($node->childNodes) as $child) {

            if ($child->nodeType === XML_TEXT_NODE) {
                continue;
            }

            if (! $child instanceof DOMElement) {
                // Comments, processing instructions, CDATA…
                $node->removeChild($child);

                continue;
            }

            $tag = strtolower($child->tagName);

            if (in_array($tag, self::DROPPED_TAGS, true)) {
                $node->removeChild($child);

                continue;
            }

            $this->cleanChildren($child, $allowedTags);

            if (! in_array($tag, $allowedTags, true)) {
                $this->unwrap($child);

                continue;
            }

            if (! $this->cleanAttributes($child, $tag)) {
                // e.g. an image with a disallowed source
                $node->removeChild($child);
            }
        }
    }

    /**
     * Keeps only the allowed attributes. Returns false if the element must be removed.
     */
    protected function cleanAttributes(DOMElement $element, string $tag): bool
    {
        $kept = [];

        if (in_array($tag, self::STYLED_TAGS, true)) {
            $style = $this->cleanStyle($element->getAttribute('style'));

            if ($style !== '') {
                $kept['style'] = $style;
            }
        }

        if ($tag === 'a') {
            $href = trim($element->getAttribute('href'));

            if (preg_match(self::LINK_TARGET, $href)) {
                $kept['href'] = $href;
                $kept['target'] = '_blank';
                $kept['rel'] = 'noopener noreferrer nofollow';
            }
        }

        if ($tag === 'img') {
            $src = trim($element->getAttribute('src'));

            if (! preg_match(self::IMAGE_SOURCE, $src)) {
                return false;
            }

            $kept['src'] = $src;
            $kept['alt'] = mb_substr($element->getAttribute('alt'), 0, 200);

            if (str_contains(' '.$element->getAttribute('class').' ', ' custom-emoticon ')) {
                $kept['class'] = 'custom-emoticon';
            }
        }

        if ($tag === 'mark' && preg_match('/\b(marker|pen)-[a-z]+\b/', $element->getAttribute('class'), $match)) {
            $kept['class'] = $match[0];
        }

        if (in_array($tag, ['pre', 'code'], true) && preg_match('/\blanguage-[a-z0-9+#-]+\b/i', $element->getAttribute('class'), $match)) {
            $kept['class'] = $match[0];
        }

        if (in_array($tag, ['td', 'th'], true)) {
            foreach (['colspan', 'rowspan'] as $span) {
                $value = $element->getAttribute($span);

                if (ctype_digit($value) && (int) $value > 1 && (int) $value <= 50) {
                    $kept[$span] = $value;
                }
            }
        }

        foreach (iterator_to_array($element->attributes) as $attribute) {
            $element->removeAttribute($attribute->nodeName);
        }

        foreach ($kept as $name => $value) {
            $element->setAttribute($name, $value);
        }

        return true;
    }

    protected function cleanStyle(string $style): string
    {
        $kept = [];

        foreach (explode(';', $style) as $declaration) {

            if (! str_contains($declaration, ':')) {
                continue;
            }

            [$property, $value] = array_map('trim', explode(':', $declaration, 2));
            $property = strtolower($property);

            if (isset(self::STYLE_RULES[$property]) && preg_match(self::STYLE_RULES[$property], $value)) {
                $kept[] = $property.': '.$value;
            }
        }

        return implode('; ', $kept);
    }

    protected function unwrap(DOMElement $element): void
    {
        $parent = $element->parentNode;

        while ($element->firstChild) {
            $parent->insertBefore($element->firstChild, $element);
        }

        $parent->removeChild($element);
    }
}
