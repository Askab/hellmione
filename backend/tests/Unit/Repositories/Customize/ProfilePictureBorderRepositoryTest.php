<?php

namespace Tests\Unit\Repositories\Customize;

use App\Models\ProfilePictureBorder;
use App\Repositories\Customize\ProfilePictureBorderRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfilePictureBorderRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private ProfilePictureBorderRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new ProfilePictureBorderRepository();
    }

    private function makeBorder(array $overrides = []): ProfilePictureBorder
    {
        return ProfilePictureBorder::create(array_merge([
            'file_id' => 1,
            'name' => 'Gold Border',
            'author' => 'Test Author',
        ], $overrides));
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_get_all_returns_all_records(): void
    {
        $this->makeBorder(['name' => 'Gold']);
        $this->makeBorder(['name' => 'Silver']);

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_create_persists_and_returns_entity(): void
    {
        $result = $this->repository->create([
            'file_id' => 1,
            'name' => 'Diamond Border',
            'author' => 'Artist',
        ]);

        $this->assertInstanceOf(ProfilePictureBorder::class, $result);
        $this->assertDatabaseHas('profile_picture_borders', ['name' => 'Diamond Border']);
    }

    public function test_get_by_id_returns_record(): void
    {
        $border = $this->makeBorder(['name' => 'Ruby Border']);

        $result = $this->repository->getById($border->id);

        $this->assertInstanceOf(ProfilePictureBorder::class, $result);
        $this->assertEquals($border->id, $result->id);
    }

    public function test_get_all_paginate_returns_total_count(): void
    {
        $this->makeBorder(['name' => 'A']);
        $this->makeBorder(['name' => 'B']);

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10]);

        $this->assertEquals(2, $result->total());
    }

    public function test_get_all_paginate_filters_by_name_query(): void
    {
        $this->makeBorder(['name' => 'Shiny Gold']);
        $this->makeBorder(['name' => 'Plain Silver']);

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10], ['query' => 'Shiny']);

        $this->assertEquals(1, $result->total());
    }

    public function test_update_modifies_existing_record(): void
    {
        $border = $this->makeBorder(['name' => 'Old Name']);

        $result = $this->repository->update($border->id, ['name' => 'New Name']);

        $this->assertTrue($result);
        $this->assertDatabaseHas('profile_picture_borders', ['id' => $border->id, 'name' => 'New Name']);
    }

    public function test_update_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->update(999, ['name' => 'X']);
    }

    public function test_delete_removes_record(): void
    {
        $border = $this->makeBorder();

        $result = $this->repository->delete($border->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('profile_picture_borders', ['id' => $border->id]);
    }

    public function test_delete_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->delete(999);
    }
}
