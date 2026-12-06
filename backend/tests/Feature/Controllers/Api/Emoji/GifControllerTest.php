<?php

namespace Tests\Feature\Controllers\Api\Emoji;

use App\Api\Gif\Interfaces\IGifProvider;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class GifControllerTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
        $this->user = User::factory()->create();
        $this->actingAs($this->user, 'sanctum');
    }

    private function gif(string $id = '42', array $overrides = []): array
    {
        return array_merge([
            'id' => $id, 'title' => 'Hello there',
            'url' => 'https://static.klipy.com/ii/hd.mp4', 'preview_url' => 'https://static.klipy.com/ii/sm.mp4',
            'poster_url' => 'https://static.klipy.com/ii/sm.jpg', 'width' => 498, 'height' => 332,
        ], $overrides);
    }

    public function test_trending_and_search_return_pages_from_the_provider(): void
    {
        $this->mock(IGifProvider::class, function ($mock) {
            $mock->shouldReceive('trending')->with(2)->andReturn(['items' => [$this->gif()], 'has_next' => true]);
            $mock->shouldReceive('search')->with('cat', 1)->andReturn(['items' => [], 'has_next' => false]);
        });

        $this->getJson('/api/gifs/trending?page=2')->assertOk()->assertJsonPath('items.0.id', '42')->assertJsonPath('has_next', true);
        $this->getJson('/api/gifs/search?q=cat')->assertOk()->assertExactJson(['items' => [], 'has_next' => false]);
    }

    public function test_search_needs_a_query(): void
    {
        $this->getJson('/api/gifs/search')->assertStatus(422)->assertJsonValidationErrors('q');
        $this->getJson('/api/gifs/search?q=a&page=0')->assertStatus(422)->assertJsonValidationErrors('page');
    }

    public function test_categories(): void
    {
        config(['api.klipy.categories' => ['hello']]);
        $this->mock(IGifProvider::class, fn ($mock) => $mock->shouldReceive('search')->with('hello', 1, 1)->andReturn(['items' => [$this->gif()], 'has_next' => true]));

        $this->getJson('/api/gifs/categories')
            ->assertOk()
            ->assertExactJson(['categories' => [['term' => 'hello', 'preview_url' => 'https://static.klipy.com/ii/sm.mp4', 'poster_url' => 'https://static.klipy.com/ii/sm.jpg']]]);
    }

    public function test_favorites_can_be_added_listed_and_removed(): void
    {
        $this->putJson('/api/gifs/favorites/42', $this->gif())->assertNoContent();
        $this->putJson('/api/gifs/favorites/43', $this->gif('ignored-in-body'))->assertNoContent();

        $this->getJson('/api/gifs/favorites')
            ->assertOk()
            ->assertJsonPath('items.0.id', '43')
            ->assertJsonPath('items.1', $this->gif());

        $this->deleteJson('/api/gifs/favorites/43')->assertNoContent();
        $this->getJson('/api/gifs/favorites')->assertJsonCount(1, 'items');
    }

    public function test_favorites_only_accept_klipy_videos(): void
    {
        $this->putJson('/api/gifs/favorites/42', $this->gif(overrides: ['url' => 'https://evil.example/x.mp4']))
            ->assertStatus(422)->assertJsonValidationErrors('url');
        $this->putJson('/api/gifs/favorites/42', $this->gif(overrides: ['preview_url' => 'http://static.klipy.com/s.mp4']))
            ->assertStatus(422)->assertJsonValidationErrors('preview_url');
        $this->putJson('/api/gifs/favorites/42', $this->gif(overrides: ['width' => 0]))
            ->assertStatus(422)->assertJsonValidationErrors('width');
        $this->putJson('/api/gifs/favorites/bad%20id', $this->gif())->assertNotFound();
    }

    public function test_favorites_are_per_user(): void
    {
        $this->putJson('/api/gifs/favorites/42', $this->gif())->assertNoContent();

        $this->actingAs(User::factory()->create(), 'sanctum');
        $this->getJson('/api/gifs/favorites')->assertExactJson(['items' => []]);
    }
}
