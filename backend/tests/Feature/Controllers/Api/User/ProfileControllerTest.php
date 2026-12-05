<?php

namespace Tests\Feature\Controllers\Api\User;

use App\Models\CoverPicture;
use App\Models\Nameplate;
use App\Models\ProfilePicture;
use App\Models\ProfilePictureBorder;
use App\Models\User;
use App\Services\Interfaces\User\IProfileService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Mockery;
use Tests\TestCase;

class ProfileControllerTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create([
            'name' => 'Santy',
            'html_name' => '<b>Santy</b>',
            'title' => 'Lowcost Dev',
            'password' => 'Old-passw0rd!',
        ]);
        $this->actingAs($this->user, 'sanctum');
    }

    // ── show ─────────────────────────────────────────────────────────────────

    public function test_show_returns_profile_with_picture_urls(): void
    {
        $border = ProfilePictureBorder::create(['file_id' => 10, 'name' => 'Pride', 'author' => 'Pixabay']);
        ProfilePicture::create([
            'file_id' => 18,
            'profile_pictureable_id' => $this->user->id,
            'profile_pictureable_type' => User::class,
            'profile_picture_border_id' => $border->id,
        ]);
        CoverPicture::create(['file_id' => 22, 'cover_pictureable_id' => $this->user->id, 'cover_pictureable_type' => User::class]);
        Nameplate::create(['user_id' => $this->user->id, 'file_id' => 30]);

        $this->getJson('/api/profile')
            ->assertOk()
            ->assertJson([
                'id' => $this->user->id,
                'name' => 'Santy',
                'html_name' => '<b>Santy</b>',
                'title' => 'Lowcost Dev',
                'avatar_url' => '/api/files/18',
                'cover_url' => '/api/files/22',
                'nameplate_url' => '/api/files/30',
                'border' => ['id' => $border->id, 'name' => 'Pride', 'url' => '/api/files/10'],
            ])
            ->assertJsonMissingPath('password');
    }

    public function test_show_returns_nulls_when_user_has_no_pictures(): void
    {
        $this->getJson('/api/profile')
            ->assertOk()
            ->assertJson(['avatar_url' => null, 'cover_url' => null, 'nameplate_url' => null, 'border' => null]);
    }

    public function test_show_sanitizes_unsafe_legacy_html_name(): void
    {
        $this->user->forceFill(['html_name' => '<img src=x onerror=alert(1)><b>Santy</b>'])->save();

        $this->getJson('/api/profile')->assertOk()->assertJsonPath('html_name', '<b>Santy</b>');
    }

    public function test_show_requires_authentication(): void
    {
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/profile')->assertUnauthorized();
    }

    // ── update ───────────────────────────────────────────────────────────────

    public function test_update_saves_sanitized_name_title_and_status(): void
    {
        $this->putJson('/api/profile', [
            'name' => '<span style="color: #ff0000">Santy</span><script>x</script>',
            'title' => 'Boss',
            'status_text' => 'Working',
        ])
            ->assertOk()
            ->assertJsonPath('html_name', '<span style="color: #ff0000">Santy</span>')
            ->assertJsonPath('name', 'Santy')
            ->assertJsonPath('title', 'Boss')
            ->assertJsonPath('status_text', 'Working');
    }

    public function test_update_rejects_name_without_visible_text(): void
    {
        $this->putJson('/api/profile', ['name' => '<b> </b>'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('name');
    }

    public function test_update_requires_name(): void
    {
        $this->putJson('/api/profile', ['title' => 'x'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('name');
    }

    public function test_update_rejects_unknown_border(): void
    {
        $this->putJson('/api/profile', ['name' => 'Santy', 'profile_picture_border_id' => 999])
            ->assertStatus(422)
            ->assertJsonValidationErrors('profile_picture_border_id');
    }

    public function test_update_rejects_too_long_title(): void
    {
        $this->putJson('/api/profile', ['name' => 'Santy', 'title' => str_repeat('x', 101)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('title');
    }

    // ── avatar / cover ───────────────────────────────────────────────────────

    public function test_update_avatar_passes_image_to_profile_service(): void
    {
        $service = $this->mock(IProfileService::class);
        $service->shouldReceive('setProfilePicture')
            ->once()
            ->with($this->user->id, Mockery::type(UploadedFile::class))
            ->andReturn(true);
        $service->shouldReceive('getProfile')->andReturn($this->user->load(IProfileService::RELATIONS));

        $this->post('/api/profile/avatar', ['image' => UploadedFile::fake()->image('me.png')], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('id', $this->user->id);
    }

    public function test_update_cover_passes_image_to_profile_service(): void
    {
        $service = $this->mock(IProfileService::class);
        $service->shouldReceive('setCoverPicture')->once()->andReturn(true);
        $service->shouldReceive('getProfile')->andReturn($this->user->load(IProfileService::RELATIONS));

        $this->post('/api/profile/cover', ['image' => UploadedFile::fake()->image('cover.jpg')], ['Accept' => 'application/json'])
            ->assertOk();
    }

    public function test_upload_rejects_non_image_file(): void
    {
        $this->mock(IProfileService::class)->shouldNotReceive('setProfilePicture');

        $this->post('/api/profile/avatar', ['image' => UploadedFile::fake()->create('virus.exe', 10)], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('image');
    }

    public function test_upload_rejects_too_large_image(): void
    {
        $this->mock(IProfileService::class)->shouldNotReceive('setCoverPicture');

        $this->post('/api/profile/cover', ['image' => UploadedFile::fake()->image('big.png')->size(10241)], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('image');
    }

    public function test_upload_returns_500_when_service_fails(): void
    {
        $this->mock(IProfileService::class)->shouldReceive('setProfilePicture')->andReturn(false);

        $this->post('/api/profile/avatar', ['image' => UploadedFile::fake()->image('me.png')], ['Accept' => 'application/json'])
            ->assertStatus(500);
    }

    // ── password ─────────────────────────────────────────────────────────────

    public function test_update_password_changes_password(): void
    {
        $this->putJson('/api/profile/password', [
            'current_password' => 'Old-passw0rd!',
            'password' => 'New-passw0rd!',
            'password_confirmation' => 'New-passw0rd!',
        ])->assertOk()->assertJsonStructure(['message']);

        $this->assertTrue(password_verify('New-passw0rd!', $this->user->fresh()->password));
    }

    public function test_update_password_rejects_wrong_current_password(): void
    {
        $this->putJson('/api/profile/password', [
            'current_password' => 'Wrong-passw0rd!',
            'password' => 'New-passw0rd!',
            'password_confirmation' => 'New-passw0rd!',
        ])->assertStatus(422)->assertJsonValidationErrors('current_password');
    }

    public function test_update_password_rejects_same_password(): void
    {
        $this->putJson('/api/profile/password', [
            'current_password' => 'Old-passw0rd!',
            'password' => 'Old-passw0rd!',
            'password_confirmation' => 'Old-passw0rd!',
        ])->assertStatus(422)->assertJsonValidationErrors('password');
    }

    public function test_update_password_enforces_requirements(): void
    {
        $this->putJson('/api/profile/password', [
            'current_password' => 'Old-passw0rd!',
            'password' => 'weakpassword',
            'password_confirmation' => 'weakpassword',
        ])->assertStatus(422)->assertJsonValidationErrors('password');
    }

    public function test_update_password_rejects_mismatched_confirmation(): void
    {
        $this->mock(IUserService::class)->shouldNotReceive('updatePassword');

        $this->putJson('/api/profile/password', [
            'current_password' => 'Old-passw0rd!',
            'password' => 'New-passw0rd!',
            'password_confirmation' => 'Other-passw0rd!',
        ])->assertStatus(422)->assertJsonValidationErrors('password');
    }
}
