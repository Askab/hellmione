<?php

namespace Tests\Unit\Services\Message;

use App\Services\Message\MessageSearchText;
use PHPUnit\Framework\TestCase;

class MessageSearchTextTest extends TestCase
{
    public function test_strips_html_keeps_words_apart_and_decodes_entities(): void
    {
        $text = MessageSearchText::build('<p><b>Hello</b><br>world &amp; <span style="color:red">friends</span></p><p>bye</p>');

        $this->assertSame('Hello world & friends bye', $text);
    }

    public function test_emoticons_count_as_their_name_and_attachments_and_gifs_are_included(): void
    {
        $text = MessageSearchText::build(
            '<p>nice <img class="custom-emoticon" src="/api/files/3" alt=":pepe:"></p>',
            ['report.pdf', 'cat.png'],
            ['title' => 'Party cat']
        );

        $this->assertSame('nice :pepe: report.pdf cat.png Party cat', $text);
    }

    public function test_empty_message(): void
    {
        $this->assertSame('', MessageSearchText::build(null));
    }
}
