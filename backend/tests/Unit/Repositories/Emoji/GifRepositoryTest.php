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
        $this->repository = new GifRepository();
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

    public function test_toggle_favorite_creates_connection_when_not_exists_and_returns_one(): void
    {
        $user = User::factory()->create();
        $gifData = [
            'external_id' => 'toggle_new',
            'url' => 'https://example.com/gif.gif',
            'tiny_url' => 'https://example.com/tiny.gif',
            'title' => 'Toggle GIF',
        ];

        $result = $this->repository->toggleFavorite($user->id, $gifData);

        $this->assertEquals(1, $result);
        $this->assertDatabaseHas('gifs', ['external_id' => 'toggle_new']);
        $this->assertDatabaseHas('users_gifs_connections', ['user_id' => $user->id]);
    }

    public function test_toggle_favorite_removes_connection_when_exists_and_returns_zero(): void
    {
        $user = User::factory()->create();
        $gif = $this->makeGif(['external_id' => 'toggle_del']);

        UsersGifsConnection::create(['user_id' => $user->id, 'gif_id' => $gif->id]);

        $gifData = [
            'external_id' => 'toggle_del',
            'url' => 'https://example.com/gif.gif',
            'tiny_url' => 'https://example.com/tiny.gif',
            'title' => 'Toggle GIF',
        ];

        $result = $this->repository->toggleFavorite($user->id, $gifData);

        $this->assertEquals(0, $result);
        $this->assertDatabaseMissing('users_gifs_connections', ['user_id' => $user->id, 'gif_id' => $gif->id]);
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
}
