<?php

namespace Tests\Unit\Services\Common;

use App\Services\Common\CacheService;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class CacheServiceTest extends TestCase
{
    private CacheService $service;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
        $this->service = new CacheService;
    }

    public function test_put_and_get_value(): void
    {
        $this->assertTrue($this->service->put('key', ['a' => 1], 60));

        $this->assertSame(['a' => 1], $this->service->get('key'));
    }

    public function test_get_returns_default_for_missing_key(): void
    {
        $this->assertSame('fallback', $this->service->get('missing', 'fallback'));
    }

    public function test_value_expires_after_ttl(): void
    {
        $this->service->put('key', 'value', 60);

        $this->travel(61)->seconds();

        $this->assertNull($this->service->get('key'));
    }

    public function test_forget_removes_value(): void
    {
        $this->service->put('key', 'value', 60);

        $this->assertTrue($this->service->forget('key'));
        $this->assertNull($this->service->get('key'));
    }

    public function test_clear_flushes_all_values(): void
    {
        $this->service->put('a', 1, 60);
        $this->service->put('b', 2, 60);

        $this->assertTrue($this->service->clear());

        $this->assertNull($this->service->get('a'));
        $this->assertNull($this->service->get('b'));
    }
}
