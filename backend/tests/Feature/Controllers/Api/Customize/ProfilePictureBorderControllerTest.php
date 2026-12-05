<?php

namespace Tests\Feature\Controllers\Api\Customize;

use App\Models\ProfilePictureBorder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfilePictureBorderControllerTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_lists_borders_with_image_urls(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');
        $border = ProfilePictureBorder::create(['file_id' => 10, 'name' => 'Pride', 'author' => 'Pixabay']);

        $this->getJson('/api/profile-picture-borders')
            ->assertOk()
            ->assertExactJson([
                ['id' => $border->id, 'name' => 'Pride', 'author' => 'Pixabay', 'url' => '/api/files/10'],
            ]);
    }

    public function test_index_requires_authentication(): void
    {
        $this->getJson('/api/profile-picture-borders')->assertUnauthorized();
    }
}
