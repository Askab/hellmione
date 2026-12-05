<?php

namespace Tests\Unit\Repositories\Customize;

use App\Models\Nameplate;
use App\Models\User;
use App\Repositories\Customize\NameplateRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NameplateRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private NameplateRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new NameplateRepository;
    }

    public function test_get_by_user_id_returns_null_when_user_has_none(): void
    {
        $user = User::factory()->create();

        $this->assertNull($this->repository->getByUserId($user->id));
    }

    public function test_refresh_for_user_creates_nameplate(): void
    {
        $user = User::factory()->create();

        $nameplate = $this->repository->refreshForUser($user->id, 5);

        $this->assertSame($user->id, $nameplate->user_id);
        $this->assertSame(5, $nameplate->file_id);
        $this->assertDatabaseHas('nameplates', ['user_id' => $user->id, 'file_id' => 5]);
    }

    public function test_refresh_for_user_updates_existing_nameplate_instead_of_adding_one(): void
    {
        $user = User::factory()->create();
        $this->repository->refreshForUser($user->id, 5);

        $this->repository->refreshForUser($user->id, 9);

        $this->assertSame(1, Nameplate::where('user_id', $user->id)->count());
        $this->assertSame(9, $this->repository->getByUserId($user->id)->file_id);
    }

    public function test_get_by_user_id_does_not_return_other_users_nameplate(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $this->repository->refreshForUser($owner->id, 5);

        $this->assertNull($this->repository->getByUserId($other->id));
    }

    public function test_get_by_id_returns_null_for_missing_record(): void
    {
        $this->assertNull($this->repository->getById(999));
    }

    public function test_delete_removes_record(): void
    {
        $user = User::factory()->create();
        $nameplate = $this->repository->refreshForUser($user->id, 5);

        $this->assertTrue($this->repository->delete($nameplate->id));
        $this->assertDatabaseMissing('nameplates', ['id' => $nameplate->id]);
    }

    public function test_delete_returns_false_for_missing_record(): void
    {
        $this->assertFalse($this->repository->delete(999));
    }

    public function test_user_relation_returns_nameplate(): void
    {
        $user = User::factory()->create();
        $this->repository->refreshForUser($user->id, 7);

        $this->assertSame(7, $user->fresh()->nameplate->file_id);
    }
}
