<?php

namespace Tests\Unit\Enums;

use App\Enums\FileKindEnum;
use Tests\TestCase;

class FileKindEnumTest extends TestCase
{
    public function test_kind_from_extension(): void
    {
        $this->assertSame(FileKindEnum::IMAGE, FileKindEnum::fromExtension('JPG'));
        $this->assertSame(FileKindEnum::VIDEO, FileKindEnum::fromExtension('webm'));
        $this->assertSame(FileKindEnum::AUDIO, FileKindEnum::fromExtension('mp3'));
        $this->assertSame(FileKindEnum::TEXT, FileKindEnum::fromExtension('php'));
        $this->assertSame(FileKindEnum::FILE, FileKindEnum::fromExtension('zip'));
        $this->assertSame(FileKindEnum::FILE, FileKindEnum::fromExtension(null));
    }

    public function test_svg_and_plain_files_are_not_opened_inline(): void
    {
        $this->assertTrue(FileKindEnum::IMAGE->opensInline('png'));
        $this->assertFalse(FileKindEnum::IMAGE->opensInline('svg'));
        $this->assertFalse(FileKindEnum::FILE->opensInline('zip'));
        $this->assertTrue(FileKindEnum::TEXT->opensInline('html'));
    }
}
