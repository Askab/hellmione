<?php

namespace Tests\Unit\Services\Common;

use App\Services\Common\HtmlSanitizerService;
use Tests\TestCase;

class HtmlSanitizerServiceTest extends TestCase
{
    private HtmlSanitizerService $sanitizer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->sanitizer = new HtmlSanitizerService;
    }

    public function test_plain_text_is_unchanged(): void
    {
        $this->assertSame('Santy', $this->sanitizer->sanitizeInline('Santy'));
    }

    public function test_empty_input_returns_empty_string(): void
    {
        $this->assertSame('', $this->sanitizer->sanitizeInline('   '));
    }

    public function test_keeps_allowed_formatting_tags(): void
    {
        $html = '<b>B</b><i>I</i><u>U</u><s>S</s><sub>1</sub><sup>2</sup>';

        $this->assertSame($html, $this->sanitizer->sanitizeInline($html));
    }

    public function test_keeps_allowed_span_styles(): void
    {
        $html = '<span style="color: #ff0000; background-color: rgb(0, 0, 0); font-size: 18px">Name</span>';

        $this->assertSame(
            '<span style="color: #ff0000; background-color: rgb(0, 0, 0); font-size: 18px">Name</span>',
            $this->sanitizer->sanitizeInline($html)
        );
    }

    public function test_removes_script_tags_with_content(): void
    {
        $this->assertSame('Hi', $this->sanitizer->sanitizeInline('Hi<script>alert(1)</script>'));
    }

    public function test_removes_event_handler_attributes(): void
    {
        $this->assertSame(
            '<b>x</b>',
            $this->sanitizer->sanitizeInline('<b onclick="alert(1)" class="a">x</b>')
        );
    }

    public function test_unwraps_disallowed_tags_but_keeps_text(): void
    {
        $this->assertSame(
            'click <b>me</b>',
            $this->sanitizer->sanitizeInline('<a href="javascript:alert(1)">click <b>me</b></a>')
        );
    }

    public function test_removes_image_tags(): void
    {
        $this->assertSame('x', $this->sanitizer->sanitizeInline('x<img src=x onerror="alert(1)">'));
    }

    public function test_drops_unsafe_style_values(): void
    {
        $html = '<span style="color: red; background-image: url(javascript:x); font-size: expression(alert(1))">x</span>';

        $this->assertSame('<span style="color: red">x</span>', $this->sanitizer->sanitizeInline($html));
    }

    public function test_span_without_any_allowed_style_loses_style_attribute(): void
    {
        $this->assertSame('<span>x</span>', $this->sanitizer->sanitizeInline('<span style="position: fixed">x</span>'));
    }

    public function test_keeps_utf8_characters(): void
    {
        $this->assertSame('<b>Árvíztűrő 🍺</b>', $this->sanitizer->sanitizeInline('<b>Árvíztűrő 🍺</b>'));
    }

    public function test_escapes_text_that_looks_like_markup(): void
    {
        $this->assertSame('a &lt; b', $this->sanitizer->sanitizeInline('a &lt; b'));
    }

    public function test_removes_html_comments(): void
    {
        $this->assertSame('ab', $this->sanitizer->sanitizeInline('a<!-- <script> -->b'));
    }

    // ── sanitizeRich ─────────────────────────────────────────────────────────

    public function test_rich_keeps_block_formatting(): void
    {
        $html = '<p>Hi</p><ul><li>a</li></ul><blockquote><p>q</p></blockquote><pre class="language-php"><code class="language-php">x</code></pre>';

        $this->assertSame($html, $this->sanitizer->sanitizeRich($html));
    }

    public function test_rich_links_open_in_new_tab_and_only_allow_safe_protocols(): void
    {
        $this->assertSame(
            '<p><a rel="noopener noreferrer nofollow" href="https://example.com" target="_blank">ok</a></p>',
            $this->sanitizer->sanitizeRich('<p><a href="https://example.com" onclick="x()">ok</a></p>')
        );

        $this->assertSame(
            '<a>bad</a>',
            $this->sanitizer->sanitizeRich('<a href="javascript:alert(1)">bad</a>')
        );
    }

    public function test_rich_keeps_custom_emoticons_and_own_files(): void
    {
        $this->assertSame(
            '<img src="/file/preview/12" alt="" class="custom-emoticon">',
            $this->sanitizer->sanitizeRich('<img src="/file/preview/12" class="custom-emoticon image_resized" onerror="x()">')
        );
    }

    public function test_rich_removes_images_with_unsafe_sources(): void
    {
        $this->assertSame('<p>x</p>', $this->sanitizer->sanitizeRich('<p>x<img src="javascript:alert(1)"></p>'));
        $this->assertSame('<p>x</p>', $this->sanitizer->sanitizeRich('<p>x<img src="data:image/svg+xml;base64,AAA"></p>'));
    }

    public function test_rich_keeps_tables_with_spans(): void
    {
        $this->assertSame(
            '<figure><table><tbody><tr><td colspan="2">a</td></tr></tbody></table></figure>',
            $this->sanitizer->sanitizeRich('<figure class="table"><table><tbody><tr><td colspan="2" style="width:10px">a</td></tr></tbody></table></figure>')
        );
    }

    public function test_rich_filters_styles(): void
    {
        $this->assertSame(
            '<p><span style="color: #ff0000; font-family: Georgia, serif">x</span></p>',
            $this->sanitizer->sanitizeRich('<p><span style="color:#ff0000;font-family:Georgia, serif;position:fixed">x</span></p>')
        );
    }

    public function test_rich_drops_forms_and_scripts(): void
    {
        $this->assertSame('<p>x</p>', $this->sanitizer->sanitizeRich('<p>x</p><form><input name="a"></form><script>alert(1)</script>'));
    }

    public function test_inline_does_not_allow_rich_tags(): void
    {
        $this->assertSame('x', $this->sanitizer->sanitizeInline('<p><a href="https://example.com">x</a></p>'));
    }

    // ── strict styles (names, new messages) ──────────────────────────────────

    public function test_inline_limits_font_size_to_the_editor_range(): void
    {
        $this->assertSame('<span style="font-size: 22px">a</span>', $this->sanitizer->sanitizeInline('<span style="font-size: 22px">a</span>'));
        $this->assertSame('<span>a</span>', $this->sanitizer->sanitizeInline('<span style="font-size: 23px">a</span>'));
        $this->assertSame('<span>a</span>', $this->sanitizer->sanitizeInline('<span style="font-size: 9px">a</span>'));
        $this->assertSame('<span>a</span>', $this->sanitizer->sanitizeInline('<span style="font-size: 2em">a</span>'));
    }

    public function test_inline_allows_only_configured_font_families(): void
    {
        $this->assertSame(
            "<span style=\"font-family: 'Harry P'\">a</span>",
            $this->sanitizer->sanitizeInline('<span style="font-family: \'harry p\', Helvetica, sans-serif">a</span>')
        );
        $this->assertSame('<span>a</span>', $this->sanitizer->sanitizeInline('<span style="font-family: Wingdings">a</span>'));
    }

    // ── sanitizeMessage ──────────────────────────────────────────────────────

    public function test_message_keeps_editor_formatting(): void
    {
        $html = '<b>B</b> <i>I</i> <u>U</u> <s>S</s> x<sub>2</sub> y<sup>3</sup><br><span style="color: #ff0000; background-color: #00ff00; font-size: 16px">c</span>';

        $this->assertSame($html, $this->sanitizer->sanitizeMessage($html));
    }

    public function test_message_drops_block_and_legacy_rich_tags(): void
    {
        $this->assertSame(
            'titlequote',
            $this->sanitizer->sanitizeMessage('<h1>title</h1><blockquote>quote</blockquote><img src="/api/files/1">')
        );
    }

    public function test_message_turns_urls_into_links_for_link_previews(): void
    {
        $this->assertSame(
            'see <a rel="noopener noreferrer nofollow" href="https://youtu.be/abc?t=1" target="_blank">https://youtu.be/abc?t=1</a>.',
            $this->sanitizer->sanitizeMessage('see https://youtu.be/abc?t=1.')
        );
    }

    public function test_message_links_urls_inside_formatting_and_several_urls(): void
    {
        $result = $this->sanitizer->sanitizeMessage('<b>a http://x.dev b https://y.dev</b>');

        $this->assertSame(
            '<b>a <a rel="noopener noreferrer nofollow" href="http://x.dev" target="_blank">http://x.dev</a> b '
            .'<a rel="noopener noreferrer nofollow" href="https://y.dev" target="_blank">https://y.dev</a></b>',
            $result
        );
    }

    public function test_message_does_not_link_javascript_or_relink_existing_links(): void
    {
        $this->assertSame('javascript:alert(1)', $this->sanitizer->sanitizeMessage('javascript:alert(1)'));
        $this->assertSame(
            '<a rel="noopener noreferrer nofollow" href="https://x.dev" target="_blank">https://x.dev</a>',
            $this->sanitizer->sanitizeMessage('<a href="https://x.dev">https://x.dev</a>')
        );
    }

    public function test_message_escapes_text(): void
    {
        $this->assertSame('a &lt; b &amp; c', $this->sanitizer->sanitizeMessage('a &lt; b &amp; c'));
    }

    public function test_rich_keeps_legacy_font_sizes_and_families(): void
    {
        $this->assertSame(
            '<p><span style="font-size: huge; font-family: Pricedown">x</span></p>',
            $this->sanitizer->sanitizeRich('<p><span style="font-size: huge; font-family: Pricedown">x</span></p>')
        );
    }

    // ── custom emoticons ─────────────────────────────────────────────────────

    public function test_message_keeps_custom_emoticons_from_our_files(): void
    {
        $this->assertSame(
            'hi <img src="/api/files/12" alt=":trollface:" class="custom-emoticon">',
            $this->sanitizer->sanitizeMessage('hi <img src="/api/files/12" alt=":trollface:" class="custom-emoticon" onerror="x()" width="999">')
        );
    }

    public function test_message_removes_other_images(): void
    {
        $this->assertSame('', $this->sanitizer->sanitizeMessage('<img src="/api/files/12">'));
        $this->assertSame('', $this->sanitizer->sanitizeMessage('<img src="https://evil.test/a.png" class="custom-emoticon">'));
        $this->assertSame('', $this->sanitizer->sanitizeMessage('<img src="/api/files/12/../../x" class="custom-emoticon">'));
    }
}
