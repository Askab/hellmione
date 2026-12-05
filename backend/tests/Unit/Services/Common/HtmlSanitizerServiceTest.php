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
}
