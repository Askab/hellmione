<?php

namespace Tests\Feature\Controllers\Emoji;

use App\Models\User;
use App\Services\Interfaces\Emoji\IGifService;
use App\Validators\Interfaces\Emoji\IGifValidator;
use Tests\TestCase;

class GifControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
    }

    // popular — constructor always calls getFavoriteExternalIds(), so every test mocks it

    public function test_popular_returns_gifs_and_favorite_ids(): void
    {
        $gifServiceMock = $this->mock(IGifService::class);
        $gifServiceMock->shouldReceive('getFavoriteExternalIds')->andReturn(['ext1', 'ext2']);
        // popular() returns Support\Collection
        $gifServiceMock->shouldReceive('popular')->andReturn(collect([]));

        $this->mock(IGifValidator::class);

        $response = $this->post('/gif/popular', []);

        $response->assertStatus(200)
            ->assertJsonPath('error', false)
            ->assertJsonStructure(['data', 'favoriteExternalIds']);
    }

    // search

    public function test_search_returns_400_on_validation_error(): void
    {
        $this->mock(IGifService::class)
            ->shouldReceive('getFavoriteExternalIds')->andReturn([]);

        $this->mock(IGifValidator::class)
            ->shouldReceive('validateSearch')
            ->andReturn(['error' => true, 'data' => ['messages' => ['query required']]]);

        $response = $this->post('/gif/search', []);

        $response->assertStatus(400);
    }

    public function test_search_returns_results_and_favorite_ids(): void
    {
        $gifServiceMock = $this->mock(IGifService::class);
        $gifServiceMock->shouldReceive('getFavoriteExternalIds')->andReturn([]);
        // search() returns Support\Collection
        $gifServiceMock->shouldReceive('search')->with('cats')->andReturn(collect([]));

        $this->mock(IGifValidator::class)
            ->shouldReceive('validateSearch')
            ->andReturn(['error' => false, 'data' => ['query' => 'cats']]);

        $response = $this->post('/gif/search', []);

        $response->assertStatus(200)
            ->assertJsonPath('error', false)
            ->assertJsonStructure(['data', 'favoriteExternalIds']);
    }

    // getFavorites

    public function test_get_favorites_returns_favorites_and_external_ids(): void
    {
        $gifServiceMock = $this->mock(IGifService::class);
        $gifServiceMock->shouldReceive('getFavoriteExternalIds')->andReturn(['abc']);
        // getFavorites() returns Support\Collection
        $gifServiceMock->shouldReceive('getFavorites')->andReturn(collect([]));

        $this->mock(IGifValidator::class);

        $response = $this->post('/gif/get-favorites', []);

        $response->assertStatus(200)->assertJsonPath('error', false)->assertJsonStructure(['favoriteExternalIds']);
    }

    // toggleFavorite

    public function test_toggle_favorite_returns_400_on_validation_error(): void
    {
        $this->mock(IGifService::class)
            ->shouldReceive('getFavoriteExternalIds')->andReturn([]);

        $this->mock(IGifValidator::class)
            ->shouldReceive('validateFavorite')
            ->andReturn(['error' => true, 'data' => ['messages' => ['external_id required']]]);

        $response = $this->post('/gif/toggle-favorite', []);

        $response->assertStatus(400);
    }

    public function test_toggle_favorite_returns_status_on_success(): void
    {
        $gifServiceMock = $this->mock(IGifService::class);
        $gifServiceMock->shouldReceive('getFavoriteExternalIds')->andReturn([]);
        // toggleFavorite() returns int
        $gifServiceMock->shouldReceive('toggleFavorite')->andReturn(1);

        $this->mock(IGifValidator::class)
            ->shouldReceive('validateFavorite')
            ->andReturn(['error' => false, 'data' => ['external_id' => 123]]);

        $response = $this->post('/gif/toggle-favorite', []);

        $response->assertStatus(200)->assertJsonPath('error', false)->assertJsonPath('data.status', 1);
    }
}
