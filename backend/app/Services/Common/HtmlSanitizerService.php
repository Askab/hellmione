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
     * Tags kept as they are (without attributes, except `style` on span).
     */
    protected const ALLOWED_TAGS = ['b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike', 'sub', 'sup', 'span', 'br'];

    /**
     * Tags removed together with their content.
     */
    protected const DROPPED_TAGS = ['script', 'style', 'iframe', 'object', 'embed', 'template', 'noscript', 'svg', 'math'];

    /**
     * Allowed CSS properties on span and the pattern their value must match.
     */
    protected const ALLOWED_STYLES = [
        'color' => '/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i',
        'background-color' => '/^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i',
        'font-size' => '/^\d{1,3}(\.\d+)?(px|em|rem|%)$/i',
    ];

    public function sanitizeInline(string $html): string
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

        $this->cleanChildren($root);

        $result = '';

        foreach ($root->childNodes as $child) {
            $result .= $document->saveHTML($child);
        }

        return trim($result);
    }

    protected function cleanChildren(DOMNode $node): void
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

            $this->cleanChildren($child);

            if (! in_array($tag, self::ALLOWED_TAGS, true)) {
                $this->unwrap($child);

                continue;
            }

            $this->cleanAttributes($child, $tag);
        }
    }

    protected function cleanAttributes(DOMElement $element, string $tag): void
    {

        $style = $tag === 'span' ? $this->cleanStyle($element->getAttribute('style')) : '';

        foreach (iterator_to_array($element->attributes) as $attribute) {
            $element->removeAttribute($attribute->nodeName);
        }

        if ($style !== '') {
            $element->setAttribute('style', $style);
        }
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

            if (isset(self::ALLOWED_STYLES[$property]) && preg_match(self::ALLOWED_STYLES[$property], $value)) {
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
