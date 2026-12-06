<?php

namespace Tests\Unit\Api\Gif;

use App\Api\Gif\Klipy\Klipy;
use App\Services\Interfaces\Common\IConfigService;
use Illuminate\Support\Facades\Http;
use Mockery;
use Tests\TestCase;

class KlipyTest extends TestCase
{
    private function klipy(): Klipy
    {
        $config = Mockery::mock(IConfigService::class);
        $config->shouldReceive('getConfigValue')->andReturnUsing(fn ($key) => [
            'api.klipy.trending-url' => 'https://api.klipy.test/{app_key}/gifs/trending?per_page={per_page}&locale={locale}',
            'api.klipy.search-url' => 'https://api.klipy.test/{app_key}/gifs/search?q={q}&per_page={per_page}&locale={locale}',
            'api.klipy.app-key' => 'KEY',
            'api.klipy.limit' => 24,
            'api.klipy.locale' => 'hu',
        ][$key]);

        return new Klipy($config);
    }

    private function item(int $id, string $type = 'gif'): array
    {
        $rendition = fn ($name, $w = 498, $h = 332) => ['url' => "https://static.klipy.com/{$id}/{$name}", 'width' => $w, 'height' => $h, 'size' => 1];

        return [
            'id' => $id,
            'title' => "Gif {$id}",
            'type' => $type,
            'file' => [
                'hd' => ['gif' => $rendition('hd.gif'), 'mp4' => $rendition('hd.mp4'), 'jpg' => $rendition('hd.jpg')],
                'sm' => ['mp4' => $rendition('sm.mp4', 220, 146), 'jpg' => $rendition('sm.jpg', 220, 146)],
            ],
        ];
    }

    public function test_trending_normalizes_items_skips_ads_and_pages(): void
    {
        Http::fake(['*' => Http::response(['result' => true, 'data' => [
            'data' => [$this->item(1), $this->item(2, 'ad')],
            'has_next' => true,
        ]])]);

        $page = $this->klipy()->trending(3);

        $this->assertSame([[
            'id' => '1', 'title' => 'Gif 1',
            'url' => 'https://static.klipy.com/1/hd.mp4',
            'preview_url' => 'https://static.klipy.com/1/sm.mp4',
            'poster_url' => 'https://static.klipy.com/1/sm.jpg',
            'width' => 498, 'height' => 332,
        ]], $page['items']);
        $this->assertTrue($page['has_next']);
        Http::assertSent(fn ($request) => $request->url() === 'https://api.klipy.test/KEY/gifs/trending?per_page=24&locale=hu&page=3');
    }

    public function test_search_encodes_the_query_once(): void
    {
        Http::fake(['*' => Http::response(['data' => ['data' => [], 'has_next' => false]])]);

        $this->klipy()->search('happy birthday', 1, 1);

        Http::assertSent(fn ($request) => str_contains($request->url(), 'q=happy%20birthday&per_page=1') && ! str_contains($request->url(), '%2520'));
    }

    public function test_errors_give_an_empty_page(): void
    {
        Http::fake(['*' => Http::response('down', 503)]);

        $this->assertSame(['items' => [], 'has_next' => false], $this->klipy()->search('x'));
    }

    public function test_items_without_videos_are_skipped(): void
    {
        $this->assertNull(Klipy::normalize(['id' => 1, 'type' => 'gif', 'file' => ['hd' => ['gif' => ['url' => 'x']]]]));
        $this->assertNull(Klipy::normalize('nope'));
    }
}
