<?php

namespace Tests\Unit\Services\Message;

use App\Services\Message\GroupFileCursor;
use PHPUnit\Framework\TestCase;

class GroupFileCursorTest extends TestCase
{
    public function test_round_trip_is_url_safe(): void
    {
        $cursor = GroupFileCursor::encode('Ünnepi kép?/+.png', 42);

        $this->assertMatchesRegularExpression('/^[A-Za-z0-9_-]+$/', $cursor);
        $this->assertSame(['value' => 'Ünnepi kép?/+.png', 'id' => 42], GroupFileCursor::decode($cursor));
    }

    public function test_numbers_are_kept_as_text(): void
    {
        $this->assertSame(['value' => '2.0000', 'id' => 1], GroupFileCursor::decode(GroupFileCursor::encode('2.0000', 1)));
    }

    public function test_rejects_anything_else(): void
    {
        foreach ([null, '', 'not-a-cursor', base64_encode('[1]'), base64_encode('["a", "1"]'), base64_encode('["a", 0]'), '!!!'] as $bad) {
            $this->assertNull(GroupFileCursor::decode($bad), var_export($bad, true));
        }
    }
}
