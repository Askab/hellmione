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
            '<p><a href="https://example.com" target="_blank" rel="noopener noreferrer nofollow">ok</a></p>',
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
}
