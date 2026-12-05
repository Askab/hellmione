<?php

namespace Tests\Unit\Services\Emoji;

use App\Models\CustomEmoji;
use App\Repositories\Interfaces\Emoji\ICustomEmojiRepository;
use App\Services\Interfaces\File\IFileService;
use Illuminate\Http\UploadedFile;
use App\Services\Emoji\CustomEmojiService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Mockery;
use Tests\TestCase;

class CustomEmojiServiceTest extends TestCase
{
    private ICustomEmojiRepository $repository;
    private IFileService $fileService;
    private CustomEmojiService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = Mockery::mock(ICustomEmojiRepository::class);
        $this->fileService = Mockery::mock(IFileService::class);
        $this->service = new CustomEmojiService($this->repository, $this->fileService);
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    public function test_get_all_delegates_to_repository(): void
    {
        $collection = new Collection();
        $this->repository->shouldReceive('getAll')->once()->andReturn($collection);

        $this->assertSame($collection, $this->service->getAll());
    }

    public function test_get_all_paginate_delegates_to_repository(): void
    {
        $paginator = Mockery::mock(LengthAwarePaginator::class);
        $this->repository->shouldReceive('getAllPaginate')
            ->with(['page' => 1], [])
            ->once()
            ->andReturn($paginator);

        $this->assertSame($paginator, $this->service->getAllPaginate(['page' => 1]));
    }

    public function test_get_by_id_delegates_to_repository(): void
    {
        $model = new CustomEmoji();
        $this->repository->shouldReceive('getById')->with(4)->once()->andReturn($model);

        $this->assertSame($model, $this->service->getById(4));
    }

    public function test_create_returns_model_on_success(): void
    {
        $model = new CustomEmoji();
        $data = ['name' => 'thumbsup', 'file_id' => 1];
        $this->repository->shouldReceive('create')->with($data)->andReturn($model);

        $this->assertSame($model, $this->service->create($data));
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['name' => 'sad']));
    }

    public function test_update_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('update')->with(1, ['name' => 'wave'])->andReturn(true);

        $this->assertTrue($this->service->update(1, ['name' => 'wave']));
    }

    public function test_update_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('update')->andReturn(false);

        $this->assertFalse($this->service->update(1, ['name' => 'wave']));
    }

    public function test_delete_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('delete')->with(2)->andReturn(true);

        $this->assertTrue($this->service->delete(2));
    }

    public function test_delete_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('delete')->andReturn(false);

        $this->assertFalse($this->service->delete(2));
    }

    // ── createFromUpload / replaceImage ──────────────────────────────────────

    private function fileWithId(int $id): \App\Models\File
    {
        return (new \App\Models\File())->forceFill(['id' => $id]);
    }

    public function test_create_from_upload_uploads_through_file_service(): void
    {
        $image = Mockery::mock(UploadedFile::class);
        $emoji = new CustomEmoji();
        $this->fileService->shouldReceive('upload')->once()->with($image)->andReturn($this->fileWithId(42));
        $this->repository->shouldReceive('create')
            ->once()
            ->with(['name' => 'trollface', 'file_id' => 42])
            ->andReturn($emoji);

        $this->assertSame($emoji, $this->service->createFromUpload('trollface', $image));
    }

    public function test_create_from_upload_returns_null_when_upload_fails(): void
    {
        $this->fileService->shouldReceive('upload')->andReturn(null);
        $this->repository->shouldNotReceive('create');

        $this->assertNull($this->service->createFromUpload('x', Mockery::mock(UploadedFile::class)));
    }

    public function test_replace_image_points_emoji_to_new_file(): void
    {
        $emoji = (new CustomEmoji())->forceFill(['id' => 3, 'name' => 'HAHAH', 'file_id' => 1]);
        $this->repository->shouldReceive('getById')->with(3)->andReturn($emoji);
        $this->fileService->shouldReceive('upload')->once()->andReturn($this->fileWithId(50));
        $this->repository->shouldReceive('update')
            ->once()
            ->with(3, ['name' => 'HAHAH', 'file_id' => 50])
            ->andReturn(true);

        $this->assertTrue($this->service->replaceImage(3, Mockery::mock(UploadedFile::class)));
    }

    public function test_replace_image_returns_false_for_unknown_emoji(): void
    {
        $this->repository->shouldReceive('getById')->with(99)->andReturn(null);
        $this->fileService->shouldNotReceive('upload');

        $this->assertFalse($this->service->replaceImage(99, Mockery::mock(UploadedFile::class)));
    }

    public function test_replace_image_returns_false_when_upload_fails(): void
    {
        $emoji = (new CustomEmoji())->forceFill(['id' => 3, 'name' => 'HAHAH', 'file_id' => 1]);
        $this->repository->shouldReceive('getById')->andReturn($emoji);
        $this->fileService->shouldReceive('upload')->andReturn(null);
        $this->repository->shouldNotReceive('update');

        $this->assertFalse($this->service->replaceImage(3, Mockery::mock(UploadedFile::class)));
    }
}
