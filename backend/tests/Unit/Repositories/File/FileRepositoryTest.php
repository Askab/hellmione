<?php

namespace Tests\Unit\Repositories\File;

use App\Models\File;
use App\Repositories\File\FileRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FileRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private FileRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new FileRepository();
    }

    private function makeFile(array $overrides = []): File
    {
        return File::create(array_merge([
            'uploader_id' => 1,
            'name' => 'test_file.png',
            'ext' => 'png',
            'size' => '1024',
        ], $overrides));
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_get_all_returns_all_records(): void
    {
        $this->makeFile(['name' => 'a.png']);
        $this->makeFile(['name' => 'b.png']);

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_create_persists_and_returns_entity(): void
    {
        $result = $this->repository->create([
            'uploader_id' => 1,
            'name' => 'photo.jpg',
            'ext' => 'jpg',
            'size' => '2048',
        ]);

        $this->assertInstanceOf(File::class, $result);
        $this->assertDatabaseHas('files', ['name' => 'photo.jpg']);
    }

    public function test_get_by_id_returns_record(): void
    {
        $file = $this->makeFile(['name' => 'test.png']);

        $result = $this->repository->getById($file->id);

        $this->assertInstanceOf(File::class, $result);
        $this->assertEquals($file->id, $result->id);
    }

    public function test_get_all_paginate_returns_total_count(): void
    {
        $this->makeFile(['name' => 'a.png']);
        $this->makeFile(['name' => 'b.png']);

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10]);

        $this->assertEquals(2, $result->total());
    }

    public function test_get_all_paginate_filters_by_name_query(): void
    {
        $this->makeFile(['name' => 'alpha.png']);
        $this->makeFile(['name' => 'beta.png']);

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10], ['query' => 'alpha']);

        $this->assertEquals(1, $result->total());
    }

    public function test_update_modifies_existing_record(): void
    {
        $file = $this->makeFile(['name' => 'old.png']);

        $result = $this->repository->update($file->id, ['name' => 'new.png']);

        $this->assertTrue($result);
        $this->assertDatabaseHas('files', ['id' => $file->id, 'name' => 'new.png']);
    }

    public function test_update_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->update(999, ['name' => 'new.png']);
    }

    public function test_delete_removes_record(): void
    {
        $file = $this->makeFile();

        $result = $this->repository->delete($file->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('files', ['id' => $file->id]);
    }

    public function test_delete_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->delete(999);
    }
}
