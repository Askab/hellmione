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
     * Names and new messages: styles limited to the editor's options (config/formatting.php).
     */
    private bool $strictStyles = false;

    /**
     * Tags removed together with their content.
     */
    protected const DROPPED_TAGS = ['script', 'style', 'iframe', 'object', 'embed', 'template', 'noscript', 'svg', 'math', 'form', 'input', 'button', 'textarea', 'select'];

    /**
     * Inline formatting (user names).
     */
    protected const INLINE_TAGS = ['b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike', 'sub', 'sup', 'span', 'br'];

    /**
     * New messages written with the SPA's mini editor (+ links added by linkify).
     */
    protected const MESSAGE_TAGS = ['b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike', 'sub', 'sup', 'span', 'br', 'a', 'img'];

    /**
     * The only image a new message may contain: a custom emoticon served from our files.
     */
    protected const EMOTICON_SOURCE = '#^/api/files/\d+$#';

    /**
     * URLs turned into links in new messages (trailing punctuation is left out).
     */
    protected const URL_PATTERN = '~https?://[^\s<>"\']+[^\s<>"\'.,;:!?)\]}]~i';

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
        return $this->sanitize($html, self::INLINE_TAGS, strictStyles: true);
    }

    public function sanitizeRich(string $html): string
    {
        // Stored messages keep their chips (sanitizeMessage() made them)
        return $this->sanitize($html, self::RICH_TAGS, strictStyles: false, chips: true);
    }

    public function sanitizeMessage(string $html): string
    {
        return $this->sanitize($html, self::MESSAGE_TAGS, strictStyles: true, linkify: true, chips: true);
    }

    /**
     * Mention / time / game chips of the editor: `<span class="mention" data-mention="user|everyone|here"
     * data-user-id="2">@Leon</span>`, `<span class="timestamp" data-time="unix" data-format="t|d|f|R">…</span>`,
     * `<span class="game-mention">🎮 Name</span>`. Only their exact form is kept, without styles.
     */
    protected bool $chips = false;

    protected const TIME_FORMATS = ['t', 'd', 'f', 'R'];

    protected function sanitize(string $html, array $allowedTags, bool $strictStyles, bool $linkify = false, bool $chips = false): string
    {
        $this->chips = $chips;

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

        $this->strictStyles = $strictStyles;
        $this->cleanChildren($root, $allowedTags);

        if ($linkify) {
            $this->linkify($root);
        }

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

        if ($tag === 'span' && $this->chips && ($chip = $this->chipAttributes($element)) !== null) {
            foreach (iterator_to_array($element->attributes) as $attribute) {
                $element->removeAttribute($attribute->nodeName);
            }
            foreach ($chip['attributes'] as $name => $value) {
                $element->setAttribute($name, $value);
            }
            // Plain text inside, nothing else
            while ($element->firstChild) {
                $element->removeChild($element->firstChild);
            }
            $element->appendChild($element->ownerDocument->createTextNode($chip['text']));

            return true;
        }

        if (in_array($tag, self::STYLED_TAGS, true)) {
            $style = $this->cleanStyle($element->getAttribute('style'));

            if ($style !== '') {
                $kept['style'] = $style;
            }
        }

        if ($tag === 'a') {
            $href = trim($element->getAttribute('href'));

            if (preg_match(self::LINK_TARGET, $href)) {
                // rel before href: MessageService::handleLinkPreview() matches that order
                $kept['rel'] = 'noopener noreferrer nofollow';
                $kept['href'] = $href;
                $kept['target'] = '_blank';
            }
        }

        if ($tag === 'img') {
            $src = trim($element->getAttribute('src'));
            $isEmoticon = str_contains(' '.$element->getAttribute('class').' ', ' custom-emoticon ');

            // New messages: custom emoticons only
            if ($this->strictStyles && (! $isEmoticon || ! preg_match(self::EMOTICON_SOURCE, $src))) {
                return false;
            }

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

            if ($this->strictStyles) {
                $value = $this->strictStyleValue($property, $value);

                if ($value !== null) {
                    $kept[] = $property.': '.$value;
                }
            } elseif (isset(self::STYLE_RULES[$property]) && preg_match(self::STYLE_RULES[$property], $value)) {
                $kept[] = $property.': '.$value;
            }
        }

        return implode('; ', $kept);
    }

    /**
     * The editor's style options: colors, a px font size within the configured range and
     * one of the configured font families. Returns the normalized value or null.
     */
    protected function strictStyleValue(string $property, string $value): ?string
    {
        if ($property === 'color' || $property === 'background-color') {
            return preg_match(self::COLOR, $value) ? $value : null;
        }

        if ($property === 'font-size') {
            if (! preg_match('/^(\d{1,2}(\.\d+)?)px$/i', $value, $match)) {
                return null;
            }

            $size = (float) $match[1];

            return $size >= config('formatting.font_size.min') && $size <= config('formatting.font_size.max')
                ? $match[1].'px'
                : null;
        }

        if ($property === 'font-family') {
            // First family of the list, without quotes
            $family = trim(explode(',', $value)[0], " \t\"'");

            foreach (config('formatting.fonts') as $allowed) {
                if (strcasecmp($allowed, $family) === 0) {
                    return "'".$allowed."'";
                }
            }
        }

        return null;
    }

    /**
     * Wraps http(s) URLs in text nodes (outside existing links) into links.
     */
    /**
     * The clean attributes and text of a chip, or null when the span is not a (valid) chip.
     */
    protected function chipAttributes(DOMElement $element): ?array
    {
        $classes = preg_split('/\s+/', trim($element->getAttribute('class')));
        $text = trim(preg_replace('/\s+/u', ' ', $element->textContent));

        if (in_array('mention', $classes, true)) {
            $kind = $element->getAttribute('data-mention');

            if (in_array($kind, ['everyone', 'here'], true)) {
                return ['attributes' => ['class' => 'mention', 'data-mention' => $kind], 'text' => '@'.$kind];
            }

            $userId = $element->getAttribute('data-user-id');
            if ($kind === 'user' && preg_match('/^[1-9]\d{0,18}$/', $userId)) {
                $name = mb_substr(ltrim($text, '@'), 0, 100);

                return ['attributes' => ['class' => 'mention', 'data-mention' => 'user', 'data-user-id' => $userId], 'text' => '@'.$name];
            }

            return null;
        }

        if (in_array('timestamp', $classes, true)) {
            $time = $element->getAttribute('data-time');
            $format = $element->getAttribute('data-format');

            if (preg_match('/^\d{1,11}$/', $time) && in_array($format, self::TIME_FORMATS, true)) {
                return ['attributes' => ['class' => 'timestamp', 'data-time' => $time, 'data-format' => $format], 'text' => mb_substr($text, 0, 60)];
            }

            return null;
        }

        if (in_array('game-mention', $classes, true) && $text !== '') {
            return ['attributes' => ['class' => 'game-mention'], 'text' => mb_substr($text, 0, 100)];
        }

        return null;
    }

    protected function linkify(DOMNode $node): void
    {
        foreach (iterator_to_array($node->childNodes) as $child) {

            if ($child instanceof DOMElement) {
                // Not inside links or chips
                if (strtolower($child->tagName) !== 'a' && ! preg_match('/\b(mention|timestamp|game-mention)\b/', $child->getAttribute('class'))) {
                    $this->linkify($child);
                }

                continue;
            }

            if ($child->nodeType !== XML_TEXT_NODE || ! preg_match(self::URL_PATTERN, $child->nodeValue)) {
                continue;
            }

            $document = $child->ownerDocument;
            $parts = preg_split(self::URL_PATTERN, $child->nodeValue, -1, PREG_SPLIT_NO_EMPTY | PREG_SPLIT_OFFSET_CAPTURE);
            preg_match_all(self::URL_PATTERN, $child->nodeValue, $urls, PREG_OFFSET_CAPTURE);

            // Rebuild the text as text + link pieces in order of their offset
            $pieces = [];
            foreach ($parts as [$text, $offset]) {
                $pieces[$offset] = $document->createTextNode($text);
            }
            foreach ($urls[0] as [$url, $offset]) {
                $link = $document->createElement('a');
                $link->setAttribute('rel', 'noopener noreferrer nofollow');
                $link->setAttribute('href', $url);
                $link->setAttribute('target', '_blank');
                $link->appendChild($document->createTextNode($url));
                $pieces[$offset] = $link;
            }
            ksort($pieces);

            foreach ($pieces as $piece) {
                $node->insertBefore($piece, $child);
            }
            $node->removeChild($child);
        }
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
