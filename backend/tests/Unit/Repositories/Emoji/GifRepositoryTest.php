<?php

namespace Tests\Unit\Repositories\Emoji;

use App\Models\Gif;
use App\Models\User;
use App\Models\UsersGifsConnection;
use App\Repositories\Emoji\GifRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GifRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private GifRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new GifRepository;
    }

    private function makeGif(array $overrides = []): Gif
    {
        return Gif::create(array_merge([
            'external_id' => uniqid('gif_'),
            'url' => 'https://example.com/gif.gif',
            'tiny_url' => 'https://example.com/tiny.gif',
            'title' => 'Test GIF',
            'slug' => 'test-gif',
        ], $overrides));
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_get_all_returns_all_records(): void
    {
        $this->makeGif();
        $this->makeGif();

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_create_persists_and_returns_entity(): void
    {
        $result = $this->repository->create([
            'external_id' => 'abc123',
            'url' => 'https://example.com/gif.gif',
            'title' => 'Funny GIF',
        ]);

        $this->assertInstanceOf(Gif::class, $result);
        $this->assertDatabaseHas('gifs', ['external_id' => 'abc123']);
    }

    public function test_get_by_id_returns_record(): void
    {
        $gif = $this->makeGif(['external_id' => 'xyz']);

        $result = $this->repository->getById($gif->id);

        $this->assertInstanceOf(Gif::class, $result);
        $this->assertEquals($gif->id, $result->id);
    }

    public function test_get_all_paginate_returns_total_count(): void
    {
        $this->makeGif();
        $this->makeGif();

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10]);

        $this->assertEquals(2, $result->total());
    }

    public function test_get_favorites_returns_gifs_linked_to_user(): void
    {
        $user = User::factory()->create();
        $gif = $this->makeGif(['external_id' => 'fav1']);

        UsersGifsConnection::create(['user_id' => $user->id, 'gif_id' => $gif->id]);

        $result = $this->repository->getFavorites($user->id);

        $this->assertCount(1, $result);
        $this->assertEquals($gif->id, $result->first()->id);
    }

    public function test_get_favorites_returns_empty_collection_when_user_has_none(): void
    {
        $user = User::factory()->create();

        $result = $this->repository->getFavorites($user->id);

        $this->assertCount(0, $result);
    }

    public function test_get_favorite_external_ids_returns_array_of_ids(): void
    {
        $user = User::factory()->create();
        $gif = $this->makeGif(['external_id' => 'ext_abc']);

        UsersGifsConnection::create(['user_id' => $user->id, 'gif_id' => $gif->id]);

        $result = $this->repository->getFavoriteExternalIds($user->id);

        $this->assertIsArray($result);
        $this->assertContains('ext_abc', $result);
    }

    public function test_update_modifies_existing_record(): void
    {
        $gif = $this->makeGif(['title' => 'Old Title']);

        $result = $this->repository->update($gif->id, ['title' => 'New Title']);

        $this->assertTrue($result);
        $this->assertDatabaseHas('gifs', ['id' => $gif->id, 'title' => 'New Title']);
    }

    public function test_update_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->update(999, ['title' => 'New']);
    }

    public function test_delete_removes_record(): void
    {
        $gif = $this->makeGif();

        $result = $this->repository->delete($gif->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('gifs', ['id' => $gif->id]);
    }

    public function test_delete_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->delete(999);
    }

    private function payload(string $id, array $overrides = []): array
    {
        return array_merge([
            'id' => $id, 'title' => 'Hi', 'url' => 'https://static.klipy.com/a.mp4',
            'preview_url' => 'https://static.klipy.com/s.mp4', 'poster_url' => 'https://static.klipy.com/p.jpg',
            'width' => 498, 'height' => 332,
        ], $overrides);
    }

    public function test_add_favorite_saves_the_gif_once_and_links_it_once(): void
    {
        $user = User::factory()->create();

        $this->repository->addFavorite($user->id, $this->payload('k1'));
        $this->repository->addFavorite($user->id, $this->payload('k1', ['title' => 'Renamed']));

        $this->assertDatabaseCount('gifs', 1);
        $this->assertDatabaseHas('gifs', [
            'external_id' => 'k1', 'title' => 'Renamed', 'tiny_url' => 'https://static.klipy.com/s.mp4',
            'poster_url' => 'https://static.klipy.com/p.jpg', 'width' => 498, 'height' => 332,
        ]);
        $this->assertSame(1, UsersGifsConnection::where('user_id', $user->id)->count());
    }

    public function test_favorites_come_newest_first(): void
    {
        $user = User::factory()->create();
        $this->repository->addFavorite($user->id, $this->payload('first'));
        $this->repository->addFavorite($user->id, $this->payload('second'));

        $this->assertSame(['second', 'first'], $this->repository->getFavorites($user->id)->pluck('external_id')->all());
    }

    public function test_remove_favorite_unlinks_only_that_users_gif(): void
    {
        $me = User::factory()->create();
        $other = User::factory()->create();
        $this->repository->addFavorite($me->id, $this->payload('k1'));
        $this->repository->addFavorite($other->id, $this->payload('k1'));

        $this->assertTrue($this->repository->removeFavorite($me->id, 'k1'));
        $this->assertFalse($this->repository->removeFavorite($me->id, 'k1'));
        $this->assertFalse($this->repository->removeFavorite($me->id, 'unknown'));

        $this->assertSame([], $this->repository->getFavoriteExternalIds($me->id));
        $this->assertSame(['k1'], $this->repository->getFavoriteExternalIds($other->id));
    }
}
