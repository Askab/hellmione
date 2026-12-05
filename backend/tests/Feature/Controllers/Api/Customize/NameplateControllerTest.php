<?php

namespace Tests\Feature\Controllers\Api\Customize;

use App\Models\Nameplate;
use App\Models\User;
use App\Services\Interfaces\Customize\INameplateService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Mockery;
use Tests\TestCase;

class NameplateControllerTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->actingAs($this->user, 'sanctum');
    }

    private function upload(UploadedFile $file)
    {
        return $this->post('/api/profile/nameplate', ['image' => $file], ['Accept' => 'application/json']);
    }

    public function test_store_uploads_nameplate_for_current_user(): void
    {
        $this->mock(INameplateService::class)
            ->shouldReceive('setForUser')
            ->once()
            ->with($this->user->id, Mockery::type(UploadedFile::class))
            ->andReturn(new Nameplate(['user_id' => $this->user->id, 'file_id' => 77]));

        $this->upload(UploadedFile::fake()->image('plate.png', 600, 120))
            ->assertOk()
            ->assertExactJson(['nameplate_url' => '/api/files/77']);
    }

    public function test_store_accepts_gif_and_webp(): void
    {
        $this->mock(INameplateService::class)
            ->shouldReceive('setForUser')
            ->twice()
            ->andReturn(new Nameplate(['user_id' => $this->user->id, 'file_id' => 1]));

        $this->upload(UploadedFile::fake()->create('plate.gif', 100, 'image/gif'))->assertOk();
        $this->upload(UploadedFile::fake()->create('plate.webp', 100, 'image/webp'))->assertOk();
    }

    public function test_store_requires_image(): void
    {
        $this->mock(INameplateService::class)->shouldNotReceive('setForUser');

        $this->postJson('/api/profile/nameplate', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('image');
    }

    public function test_store_rejects_disallowed_type(): void
    {
        $this->mock(INameplateService::class)->shouldNotReceive('setForUser');

        $this->upload(UploadedFile::fake()->create('plate.svg', 10, 'image/svg+xml'))
            ->assertStatus(422)
            ->assertJsonValidationErrors('image');
    }

    public function test_store_rejects_file_over_10_mb(): void
    {
        $this->mock(INameplateService::class)->shouldNotReceive('setForUser');

        $this->upload(UploadedFile::fake()->image('plate.png')->size(10241))
            ->assertStatus(422)
            ->assertJsonValidationErrors('image');
    }

    public function test_store_returns_500_when_upload_fails(): void
    {
        $this->mock(INameplateService::class)->shouldReceive('setForUser')->andReturn(null);

        $this->upload(UploadedFile::fake()->image('plate.png'))->assertStatus(500);
    }

    public function test_destroy_removes_nameplate(): void
    {
        $this->mock(INameplateService::class)
            ->shouldReceive('removeForUser')
            ->once()
            ->with($this->user->id)
            ->andReturn(true);

        $this->deleteJson('/api/profile/nameplate')->assertNoContent();
    }

    public function test_destroy_returns_404_when_user_has_no_nameplate(): void
    {
        $this->mock(INameplateService::class)->shouldReceive('removeForUser')->andReturn(false);

        $this->deleteJson('/api/profile/nameplate')->assertNotFound();
    }

    public function test_requires_authentication(): void
    {
        $this->app['auth']->forgetGuards();

        $this->deleteJson('/api/profile/nameplate')->assertUnauthorized();
    }
}
