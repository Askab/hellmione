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

        $this->repository = Mockery::mock(IGifRepository::class);
        $this->provider = Mockery::mock(IGifProvider::class);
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
        $user = new User;
        $user->id = $id;

        return $user;
    }

    public function test_get_all_delegates_to_repository(): void
    {
        $collection = new Collection;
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
        $model = new Gif;
        $this->repository->shouldReceive('getById')->with(1)->once()->andReturn($model);

        $this->assertSame($model, $this->service->getById(1));
    }

    public function test_create_returns_model_on_success(): void
    {
        $model = new Gif;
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

    private function gif(string $id = '1'): array
    {
        return ['id' => $id, 'title' => 'Hi', 'url' => 'https://static.klipy.com/a.mp4', 'preview_url' => 'https://static.klipy.com/s.mp4', 'poster_url' => null, 'width' => 4, 'height' => 3];
    }

    public function test_trending_is_cached_per_page(): void
    {
        $page = ['items' => [$this->gif()], 'has_next' => true];
        $this->provider->shouldReceive('trending')->with(2)->once()->andReturn($page);

        $this->assertSame($page, $this->service->trending(2));
        $this->assertSame($page, $this->service->trending(2));
    }

    public function test_search_trims_and_caches_case_insensitively(): void
    {
        $page = ['items' => [$this->gif()], 'has_next' => false];
        $this->provider->shouldReceive('search')->with('happy birthday', 1)->once()->andReturn($page);

        $this->assertSame($page, $this->service->search('  happy birthday '));
        $this->assertSame($page, $this->service->search('Happy Birthday'));
    }

    public function test_categories_use_the_first_result_of_each_term_and_are_cached(): void
    {
        $this->configService->shouldReceive('getConfigValue')->with('api.klipy.categories')->once()->andReturn(['hello', 'nothing']);
        $this->provider->shouldReceive('search')->with('hello', 1, 1)->once()->andReturn(['items' => [$this->gif()], 'has_next' => true]);
        $this->provider->shouldReceive('search')->with('nothing', 1, 1)->once()->andReturn(['items' => [], 'has_next' => false]);

        $expected = [
            ['term' => 'hello', 'preview_url' => 'https://static.klipy.com/s.mp4', 'poster_url' => null],
            ['term' => 'nothing', 'preview_url' => null, 'poster_url' => null],
        ];
        $this->assertSame($expected, $this->service->categories());
        $this->assertSame($expected, $this->service->categories());
    }

    public function test_favorites_are_mapped_to_the_picker_shape(): void
    {
        $new = new Gif(['external_id' => 'a', 'title' => 'New', 'url' => 'https://v/a.mp4', 'tiny_url' => 'https://v/s.mp4', 'poster_url' => 'https://v/p.jpg', 'width' => 498, 'height' => 332]);
        $legacy = new Gif(['external_id' => 'b', 'title' => null, 'url' => 'https://v/old.gif', 'tiny_url' => null]);
        $this->repository->shouldReceive('getFavorites')->with(7)->andReturn(new Collection([$new, $legacy]));

        $this->assertSame([
            ['id' => 'a', 'title' => 'New', 'url' => 'https://v/a.mp4', 'preview_url' => 'https://v/s.mp4', 'poster_url' => 'https://v/p.jpg', 'width' => 498, 'height' => 332],
            // Saved by the old UI: no preview or size
            ['id' => 'b', 'title' => '', 'url' => 'https://v/old.gif', 'preview_url' => 'https://v/old.gif', 'poster_url' => null, 'width' => 1, 'height' => 1],
        ], $this->service->favorites(7));
    }

    public function test_add_and_remove_favorites_delegate_to_the_repository(): void
    {
        $this->repository->shouldReceive('addFavorite')->with(7, $this->gif())->once();
        $this->repository->shouldReceive('removeFavorite')->with(7, '1')->once()->andReturn(true);

        $this->service->addFavorite(7, $this->gif());
        $this->service->removeFavorite(7, '1');
        $this->addToAssertionCount(2);
    }
}
