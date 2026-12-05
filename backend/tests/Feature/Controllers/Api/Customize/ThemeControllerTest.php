<?php

namespace Tests\Feature\Controllers\Api\Customize;

use App\Models\Theme;
use App\Models\User;
use App\Models\UsersThemesConnection;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ThemeControllerTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Theme $default;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->actingAs($this->user, 'sanctum');

        $this->default = Theme::forceCreate([
            'name' => 'Default',
            'data' => json_encode(['name' => 'Default', 'is-system' => true, 'data' => ['accent-color' => '#45CC2D']]),
            'is_system' => true,
        ]);
    }

    private function payload(array $overrides = []): array
    {
        return array_replace_recursive([
            'name' => 'Neon',
            'data' => [
                'body' => ['animationClass' => 'theme-aurora', 'gradient' => ['colors' => ['#111111', '#222222'], 'angle' => 90]],
                'accent-color' => '#45cc2d',
                'bg-main-window' => '#2c2d32',
                'bg-main-message-container' => '#2c2d32',
                'opacity-window' => 0.7,
                'group-name-color' => '#b5e61d',
                'group-title-color' => '#b5e61d',
                'my-message-color' => '#55af56',
                'other-message-color' => '#f0f0f0',
                'title-brackets-color' => '#499144',
            ],
        ], $overrides);
    }

    private function ownTheme(User $owner, bool $active = false): Theme
    {
        $theme = Theme::create(['name' => 'Own', 'data' => json_encode(['data' => []])]);
        UsersThemesConnection::create(['user_id' => $owner->id, 'theme_id' => $theme->id, 'is_active' => $active]);

        return $theme;
    }

    // ── index ────────────────────────────────────────────────────────────────

    public function test_index_falls_back_to_system_theme_for_new_user(): void
    {
        $this->getJson('/api/themes')
            ->assertOk()
            ->assertJsonPath('active_theme_id', $this->default->id)
            ->assertJsonPath('themes.0.name', 'Default')
            ->assertJsonPath('themes.0.is_system', true)
            ->assertJsonPath('themes.0.data.accent-color', '#45CC2D');
    }

    public function test_index_lists_own_themes_but_not_other_users_themes(): void
    {
        $mine = $this->ownTheme($this->user, active: true);
        $this->ownTheme(User::factory()->create());

        $response = $this->getJson('/api/themes')->assertOk();

        $this->assertEqualsCanonicalizing([$this->default->id, $mine->id], array_column($response->json('themes'), 'id'));
        $response->assertJsonPath('active_theme_id', $mine->id);
    }

    // ── store ────────────────────────────────────────────────────────────────

    public function test_store_creates_and_activates_theme(): void
    {
        $response = $this->postJson('/api/themes', $this->payload())
            ->assertCreated()
            ->assertJsonPath('name', 'Neon')
            ->assertJsonPath('is_system', false)
            ->assertJsonPath('data.bg-main-gradient', '#111111, #222222')
            ->assertJsonPath('data.body.animationClass', 'theme-aurora');

        $this->getJson('/api/themes')->assertJsonPath('active_theme_id', $response->json('id'));
    }

    public function test_store_rejects_non_hex_colors(): void
    {
        $this->postJson('/api/themes', $this->payload(['data' => ['accent-color' => 'red; background: url(x)']]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('data.accent-color');
    }

    public function test_store_rejects_unknown_animation(): void
    {
        $this->postJson('/api/themes', $this->payload(['data' => ['body' => ['animationClass' => 'evil']]]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('data.body.animationClass');
    }

    public function test_store_rejects_out_of_range_angle_and_opacity(): void
    {
        $this->postJson('/api/themes', $this->payload(['data' => [
            'body' => ['gradient' => ['angle' => 400]],
            'opacity-window' => 2,
        ]]))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['data.body.gradient.angle', 'data.opacity-window']);
    }

    public function test_store_requires_name_and_gradient_colors(): void
    {
        $payload = $this->payload();
        unset($payload['name']);
        $payload['data']['body']['gradient']['colors'] = [];

        $this->postJson('/api/themes', $payload)
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'data.body.gradient.colors']);
    }

    // ── update ───────────────────────────────────────────────────────────────

    public function test_update_changes_own_theme(): void
    {
        $theme = $this->ownTheme($this->user);

        $this->putJson("/api/themes/{$theme->id}", $this->payload(['name' => 'Renamed']))
            ->assertOk()
            ->assertJsonPath('name', 'Renamed')
            ->assertJsonPath('data.accent-color', '#45cc2d');
    }

    public function test_update_forbids_system_theme(): void
    {
        $this->putJson("/api/themes/{$this->default->id}", $this->payload())->assertForbidden();
    }

    public function test_update_forbids_other_users_theme(): void
    {
        $theme = $this->ownTheme(User::factory()->create());

        $this->putJson("/api/themes/{$theme->id}", $this->payload())->assertForbidden();
        $this->assertDatabaseHas('themes', ['id' => $theme->id, 'name' => 'Own']);
    }

    // ── activate ─────────────────────────────────────────────────────────────

    public function test_activate_system_theme(): void
    {
        $this->ownTheme($this->user, active: true);

        $this->postJson("/api/themes/{$this->default->id}/activate")
            ->assertOk()
            ->assertExactJson(['active_theme_id' => $this->default->id]);
    }

    public function test_activate_other_users_theme_returns_404(): void
    {
        $theme = $this->ownTheme(User::factory()->create());

        $this->postJson("/api/themes/{$theme->id}/activate")->assertNotFound();
    }

    public function test_activate_unknown_theme_returns_404(): void
    {
        $this->postJson('/api/themes/999/activate')->assertNotFound();
    }

    // ── destroy ──────────────────────────────────────────────────────────────

    public function test_destroy_deletes_own_active_theme_and_falls_back_to_system(): void
    {
        $theme = $this->ownTheme($this->user, active: true);

        $this->deleteJson("/api/themes/{$theme->id}")
            ->assertOk()
            ->assertExactJson(['active_theme_id' => $this->default->id]);

        $this->assertDatabaseMissing('themes', ['id' => $theme->id]);
    }

    public function test_destroy_forbids_system_theme(): void
    {
        $this->deleteJson("/api/themes/{$this->default->id}")->assertForbidden();
        $this->assertDatabaseHas('themes', ['id' => $this->default->id]);
    }

    public function test_destroy_forbids_other_users_theme(): void
    {
        $theme = $this->ownTheme(User::factory()->create());

        $this->deleteJson("/api/themes/{$theme->id}")->assertForbidden();
        $this->assertDatabaseHas('themes', ['id' => $theme->id]);
    }
}
