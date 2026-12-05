<?php

namespace Tests\Unit\Services\Emoji;

use App\Api\Gif\Interfaces\IGifProvider;
use App\Models\Gif;
use App\Models\User;
use App\Repositories\Interfaces\Emoji\IGifRepository;
use App\Services\Emoji\GifService;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Collection as SupportCollection;
use Illuminate\Support\Facades\Cache;
use Mockery;
use Tests\TestCase;

class GifServiceTest extends TestCase
{
    private IGifRepository $repository;
    private IGifProvider $provider;
    private IUserService $userService;
    private IConfigService $configService;
    private GifService $service;

    protected function setUp(): void
    {
        parent::setUp();
        config(['cache.default' => 'array']);
        Cache::flush();

        $this->repository  = Mockery::mock(IGifRepository::class);
        $this->provider    = Mockery::mock(IGifProvider::class);
        $this->userService = Mockery::mock(IUserService::class);
        $this->configService = Mockery::mock(IConfigService::class);
        $this->service = new GifService(
            $this->repository,
            $this->provider,
            $this->userService,
            $this->configService
        );
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    private function makeUser(int $id): User
    {
        $user = new User();
        $user->id = $id;
        return $user;
    }

    public function test_get_all_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getAll')->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getAll());
    }

    public function test_get_all_paginate_delegates_to_repository(): void
    {
        $paginator = Mockery::mock(LengthAwarePaginator::class);
        $this->repository->shouldReceive('getAllPaginate')
            ->with(['page' => 1], [])
            ->once()
            ->andReturn($paginator);

        $this->assertSame($paginator, $this->service->getAllPaginate(['page' => 1]));
    }

    public function test_get_by_id_delegates_to_repository(): void
    {
        $model = new Gif();
        $this->repository->shouldReceive('getById')->with(1)->once()->andReturn($model);

        $this->assertSame($model, $this->service->getById(1));
    }

    public function test_get_favorites_maps_gif_data_to_expected_structure(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(7));

        $gif = new Gif();
        $gif->external_id = 'abc123';
        $gif->url = 'https://example.com/gif.gif';
        $gif->tiny_url = 'https://example.com/gif_tiny.gif';
        $gif->slug = 'funny-gif';
        $gif->title = 'Funny GIF';

        $this->repository->shouldReceive('getFavorites')->with(7)->andReturn(new Collection([$gif]));

        $result = $this->service->getFavorites();

        $this->assertCount(1, $result);
        $item = $result->first();
        $this->assertEquals('abc123', $item['id']);
        $this->assertEquals('https://example.com/gif.gif', $item['file']['hd']['gif']['url']);
        $this->assertEquals('https://example.com/gif_tiny.gif', $item['file']['sm']['gif']['url']);
        $this->assertEquals('funny-gif', $item['slug']);
        $this->assertEquals('Funny GIF', $item['title']);
    }

    public function test_get_favorites_returns_empty_collection_when_no_favorites(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(7));
        $this->repository->shouldReceive('getFavorites')->with(7)->andReturn(new Collection([]));

        $result = $this->service->getFavorites();

        $this->assertCount(0, $result);
    }

    public function test_get_favorite_external_ids_delegates_to_repository(): void
    {
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(7));
        $this->repository->shouldReceive('getFavoriteExternalIds')->with(7)->andReturn(['abc', 'xyz']);

        $this->assertEquals(['abc', 'xyz'], $this->service->getFavoriteExternalIds());
    }

    public function test_create_returns_model_on_success(): void
    {
        $model = new Gif();
        $data = ['external_id' => 'abc'];
        $this->repository->shouldReceive('create')->with($data)->andReturn($model);

        $this->assertSame($model, $this->service->create($data));
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['external_id' => 'abc']));
    }

    public function test_update_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('update')->with(1, ['title' => 'New'])->andReturn(true);

        $this->assertTrue($this->service->update(1, ['title' => 'New']));
    }

    public function test_update_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('update')->andReturn(false);

        $this->assertFalse($this->service->update(1, ['title' => 'New']));
    }

    public function test_delete_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('delete')->with(2)->andReturn(true);

        $this->assertTrue($this->service->delete(2));
    }

    public function test_delete_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('delete')->andReturn(false);

        $this->assertFalse($this->service->delete(2));
    }

    public function test_popular_returns_cached_result_when_available(): void
    {
        $cachedGifs = collect(['gif1', 'gif2']);
        Cache::put('popular_gifs', $cachedGifs);

        $this->provider->shouldNotReceive('popular');

        $result = $this->service->popular();

        $this->assertSame($cachedGifs, $result);
    }

    public function test_popular_fetches_from_provider_and_caches_when_not_cached(): void
    {
        $gifs = collect(['gif1']);
        $this->provider->shouldReceive('popular')->once()->andReturn($gifs);

        $result = $this->service->popular();

        $this->assertSame($gifs, $result);
        $this->assertSame($gifs, Cache::get('popular_gifs'));
    }

    public function test_search_url_encodes_query_and_delegates_to_provider(): void
    {
        $gifs = collect(['result']);
        // urlencode() converts spaces to '+', not '%20'
        $this->provider->shouldReceive('search')->with('hello+world')->once()->andReturn($gifs);

        $result = $this->service->search('hello world');

        $this->assertSame($gifs, $result);
    }

    public function test_toggle_favorite_delegates_to_repository_with_user_id(): void
    {
        $gifData = ['external_id' => 'xyz'];
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->makeUser(7));
        $this->repository->shouldReceive('toggleFavorite')->with(7, $gifData)->andReturn(1);

        $this->assertEquals(1, $this->service->toggleFavorite($gifData));
    }
}
