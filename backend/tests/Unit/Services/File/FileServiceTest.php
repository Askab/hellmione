<?php

namespace Tests\Unit\Services\File;

use App\Models\File;
use App\Repositories\Interfaces\File\IFileRepository;
use App\Services\File\FileService;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\User\IUserService;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File as FileFacade;
use Mockery;
use Tests\TestCase;

class FileServiceTest extends TestCase
{
    private IFileRepository $repository;
    private IConfigService $configService;
    private IUserService $userService;
    private FileService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository    = Mockery::mock(IFileRepository::class);
        $this->configService = Mockery::mock(IConfigService::class);
        $this->userService   = Mockery::mock(IUserService::class);
        $this->service = new FileService($this->repository, $this->configService, $this->userService);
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
        $model = new File();
        $this->repository->shouldReceive('getById')->with(10)->once()->andReturn($model);

        $this->assertSame($model, $this->service->getById(10));
    }

    public function test_create_returns_model_on_success(): void
    {
        $model = new File();
        $data = ['name' => 'file.txt'];
        $this->repository->shouldReceive('create')->with($data)->andReturn($model);

        $this->assertSame($model, $this->service->create($data));
    }

    public function test_create_returns_null_when_repository_returns_null(): void
    {
        $this->repository->shouldReceive('create')->andReturn(null);

        $this->assertNull($this->service->create(['name' => 'file.txt']));
    }

    public function test_update_returns_true_on_success(): void
    {
        $this->repository->shouldReceive('update')->with(1, ['name' => 'new.txt'])->andReturn(true);

        $this->assertTrue($this->service->update(1, ['name' => 'new.txt']));
    }

    public function test_update_returns_false_on_failure(): void
    {
        $this->repository->shouldReceive('update')->andReturn(false);

        $this->assertFalse($this->service->update(1, ['name' => 'new.txt']));
    }

    public function test_get_full_file_path_builds_path_from_config(): void
    {
        $this->configService->shouldReceive('getConfigValue')
            ->with('file')
            ->andReturn(['storage_user_upload_path' => 'app/uploads']);

        $mockFileModel = Mockery::mock(File::class);
        $mockFileModel->shouldReceive('getAttribute')
            ->with('name')
            ->andReturn('image.png');

        $mockFileModel->shouldReceive('getAttribute')
            ->with('uploader_id')
            ->andReturn(1);

        $result = $this->service->getFullFilePathForReading($mockFileModel);

        $this->assertStringEndsWith('app/uploads/image.png', $result);
    }

    public function test_delete_returns_false_when_repository_delete_fails(): void
    {
        $file = new File();
        $file->name = 'test.txt';

        $this->configService->shouldReceive('getConfigValue')
            ->with('file')
            ->andReturn(['storage_user_upload_path' => 'app/uploads']);

        $this->repository->shouldReceive('getById')->with(5)->andReturn($file);
        FileFacade::shouldReceive('exists')->andReturn(false);
        $this->repository->shouldReceive('delete')->with(5)->andReturn(false);

        $this->assertFalse($this->service->delete(5));
    }

    public function test_delete_returns_true_when_file_does_not_exist_on_disk_and_repository_succeeds(): void
    {
        $file = new File();
        $file->name = 'ghost.txt';

        $this->configService->shouldReceive('getConfigValue')
            ->with('file')
            ->andReturn(['storage_user_upload_path' => 'app/uploads']);

        $this->repository->shouldReceive('getById')->with(6)->andReturn($file);
        FileFacade::shouldReceive('exists')->andReturn(false);
        $this->repository->shouldReceive('delete')->with(6)->andReturn(true);

        $this->assertTrue($this->service->delete(6));
    }

    public function test_store_returns_error_when_upload_fails(): void
    {
        $uploadedFile = Mockery::mock(UploadedFile::class);
        $uploadedFile->shouldReceive('getClientOriginalExtension')->andReturn('jpg');
        $uploadedFile->shouldReceive('getClientOriginalName')->andReturn('photo.jpg');
        $uploadedFile->shouldReceive('getSize')->andReturn(1024);
        $uploadedFile->shouldReceive('path')->andReturn('/tmp/phpXXXXXX');

        //Test user
        $user = Mockery::mock(\App\Models\User::class);
        $user->shouldReceive('getAttribute')->with('id')->andReturn(1);
        $user->shouldReceive('getAttribute')->with('name')->andReturn('John Doe');

        $this->userService->shouldReceive('getCurrentUser')->andReturn($user);

        $this->configService->shouldReceive('getConfigValue')
            ->with('file')
            ->andReturn(['storage_user_upload_path' => 'app/uploads']);

        // move_uploaded_file will fail in CLI/test context, so we expect an error response
        $result = $this->service->store($uploadedFile);

        $this->assertTrue($result['error']);
        $this->assertArrayHasKey('message', $result['data']);
    }
}
