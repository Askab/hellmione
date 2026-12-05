<?php

namespace Tests\Unit\Repositories\Common;

use App\Models\ProfilePicture;
use App\Repositories\Common\ProfilePictureRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfilePictureRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private ProfilePictureRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new ProfilePictureRepository();
    }

    private function makePicture(array $overrides = []): ProfilePicture
    {
        return ProfilePicture::create(array_merge([
            'file_id' => 1,
            'profile_pictureable_type' => 'App\\Models\\User',
            'profile_pictureable_id' => 1,
        ], $overrides));
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_get_all_returns_all_records(): void
    {
        $this->makePicture(['profile_pictureable_id' => 1]);
        $this->makePicture(['profile_pictureable_id' => 2]);

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_create_persists_and_returns_entity(): void
    {
        $data = [
            'file_id' => 1,
            'profile_pictureable_type' => 'App\\Models\\User',
            'profile_pictureable_id' => 5,
        ];

        $result = $this->repository->create($data);

        $this->assertInstanceOf(ProfilePicture::class, $result);
        $this->assertDatabaseHas('profile_pictures', ['profile_pictureable_id' => 5]);
    }

    public function test_get_by_id_returns_record(): void
    {
        $picture = $this->makePicture(['profile_pictureable_id' => 3]);

        $result = $this->repository->getById($picture->id);

        $this->assertInstanceOf(ProfilePicture::class, $result);
        $this->assertEquals($picture->id, $result->id);
    }

    public function test_get_by_type_id_returns_matching_record(): void
    {
        $this->makePicture(['profile_pictureable_type' => 'App\\Models\\User', 'profile_pictureable_id' => 10]);

        $result = $this->repository->getByTypeId(10, 'App\\Models\\User');

        $this->assertNotNull($result);
        $this->assertEquals(10, $result->profile_pictureable_id);
    }

    public function test_get_by_type_id_returns_null_when_not_found(): void
    {
        $result = $this->repository->getByTypeId(999, 'App\\Models\\User');

        $this->assertNull($result);
    }

    public function test_get_all_paginate_returns_total_count(): void
    {
        $this->makePicture(['profile_pictureable_id' => 1]);
        $this->makePicture(['profile_pictureable_id' => 2]);

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10]);

        $this->assertEquals(2, $result->total());
    }

    public function test_update_modifies_existing_record(): void
    {
        $this->makePicture([
            'file_id' => 1,
            'profile_pictureable_type' => 'App\\Models\\User',
            'profile_pictureable_id' => 5,
        ]);

        $result = $this->repository->update([
            'file_id' => 2,
            'profile_pictureable_type' => 'App\\Models\\User',
            'profile_pictureable_id' => 5,
        ]);

        $this->assertTrue($result);
        $this->assertDatabaseHas('profile_pictures', ['profile_pictureable_id' => 5, 'file_id' => 2]);
    }

    public function test_update_returns_false_when_record_not_found(): void
    {
        $result = $this->repository->update([
            'file_id' => 1,
            'profile_pictureable_type' => 'App\\Models\\User',
            'profile_pictureable_id' => 999,
        ]);

        $this->assertFalse($result);
    }

    public function test_refresh_creates_record_when_not_exists(): void
    {
        $result = $this->repository->refresh([
            'file_id' => 1,
            'profile_pictureable_type' => 'App\\Models\\User',
            'profile_pictureable_id' => 7,
        ]);

        $this->assertTrue($result);
        $this->assertDatabaseHas('profile_pictures', ['profile_pictureable_id' => 7]);
    }

    public function test_refresh_updates_record_when_already_exists(): void
    {
        $this->makePicture([
            'file_id' => 1,
            'profile_pictureable_type' => 'App\\Models\\User',
            'profile_pictureable_id' => 7,
        ]);

        $result = $this->repository->refresh([
            'file_id' => 3,
            'profile_pictureable_type' => 'App\\Models\\User',
            'profile_pictureable_id' => 7,
        ]);

        $this->assertTrue($result);
        $this->assertDatabaseHas('profile_pictures', ['profile_pictureable_id' => 7, 'file_id' => 3]);
        $this->assertDatabaseCount('profile_pictures', 1);
    }

    public function test_delete_removes_record(): void
    {
        $picture = $this->makePicture();

        $result = $this->repository->delete($picture->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('profile_pictures', ['id' => $picture->id]);
    }

    public function test_delete_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->delete(999);
    }
}
