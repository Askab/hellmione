<?php

namespace Tests\Unit\Services\File;

use App\Models\File;
use App\Models\User;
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
        $this->repository = Mockery::mock(IFileRepository::class);
        $this->configService = Mockery::mock(IConfigService::class);
        $this->userService = Mockery::mock(IUserService::class);
        $this->service = new FileService($this->repository, $this->configService, $this->userService);
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    public function test_get_all_delegates_to_repository(): void
    {
        $collection = new Collection;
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
        $model = new File;
        $this->repository->shouldReceive('getById')->with(10)->once()->andReturn($model);

        $this->assertSame($model, $this->service->getById(10));
    }

    public function test_create_returns_model_on_success(): void
    {
        $model = new File;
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
        $file = new File;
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
        $file = new File;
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

        // Test user
        $user = Mockery::mock(User::class);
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

    // ── upload ───────────────────────────────────────────────────────────────

    private function partialService(): FileService
    {
        return Mockery::mock(FileService::class, [$this->repository, $this->configService, $this->userService])
            ->makePartial();
    }

    private function currentUser(int $id): User
    {
        return (new User)->forceFill(['id' => $id]);
    }

    public function test_upload_stores_file_and_creates_record_for_current_user(): void
    {
        $service = $this->partialService();
        $uploadedFile = Mockery::mock(UploadedFile::class);
        $service->shouldReceive('store')->once()->with($uploadedFile)->andReturn([
            'error' => false,
            'data' => ['filename' => 'plate_123.png', 'extension' => 'png', 'size' => 12.5],
        ]);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(7));

        $file = new File;
        $this->repository->shouldReceive('create')
            ->once()
            ->with(Mockery::on(fn (array $data) => $data['uploader_id'] === 7
                && $data['name'] === 'plate_123.png'
                && $data['ext'] === 'png'
                && $data['size'] === 12.5))
            ->andReturn($file);

        $this->assertSame($file, $service->upload($uploadedFile));
    }

    public function test_upload_returns_null_and_creates_nothing_when_store_fails(): void
    {
        $service = $this->partialService();
        $service->shouldReceive('store')->once()->andReturn([
            'error' => true,
            'data' => ['message' => 'File upload error!'],
        ]);
        $this->repository->shouldNotReceive('create');

        $this->assertNull($service->upload(Mockery::mock(UploadedFile::class)));
    }

    public function test_upload_returns_null_when_record_cannot_be_created(): void
    {
        $service = $this->partialService();
        $service->shouldReceive('store')->andReturn([
            'error' => false,
            'data' => ['filename' => 'a.png', 'extension' => 'png', 'size' => 1],
        ]);
        $this->userService->shouldReceive('getCurrentUser')->andReturn($this->currentUser(7));
        $this->repository->shouldReceive('create')->andReturn(null);
        $path = storage_path('framework/testing/orphan_'.uniqid().'.png');
        @mkdir(dirname($path), 0777, true);
        file_put_contents($path, 'png');
        $service->shouldReceive('getFullFilePathForWriting')->with('a.png')->andReturn($path);

        $this->assertNull($service->upload(Mockery::mock(UploadedFile::class)));
        $this->assertFileDoesNotExist($path);
    }

    public function test_delete_returns_false_when_file_record_does_not_exist(): void
    {
        $this->repository->shouldReceive('getById')->with(404)->andReturn(null);
        $this->repository->shouldNotReceive('delete');

        $this->assertFalse($this->service->delete(404));
    }

    public function test_get_by_id_returns_null_for_missing_file(): void
    {
        $this->repository->shouldReceive('getById')->with(404)->andReturn(null);

        $this->assertNull($this->service->getById(404));
    }

    private function file(array $attributes): File
    {
        $file = new File($attributes + ['uploader_id' => 1, 'name' => 'a.png', 'ext' => 'png', 'size' => 1]);
        $file->id = $attributes['id'] ?? 10;

        return $file;
    }

    public function test_can_view_a_sent_attachment_only_through_its_groups(): void
    {
        $this->repository->shouldReceive('isAttachedToMessage')->with(10)->andReturn(true);
        $this->repository->shouldReceive('isVisibleThroughMessages')->with(10, 2)->andReturn(true);
        $this->repository->shouldReceive('isVisibleThroughMessages')->with(10, 3)->andReturn(false);

        $this->assertTrue($this->service->canView($this->file(['is_attachment' => true]), 2));
        $this->assertFalse($this->service->canView($this->file(['is_attachment' => true]), 3));
    }

    public function test_can_view_an_unsent_attachment_only_as_its_uploader(): void
    {
        $this->repository->shouldReceive('isAttachedToMessage')->andReturn(false);

        $this->assertTrue($this->service->canView($this->file(['is_attachment' => true, 'uploader_id' => 1]), 1));
        $this->assertFalse($this->service->canView($this->file(['is_attachment' => true, 'uploader_id' => 1]), 2));
    }

    public function test_everyone_can_view_other_files(): void
    {
        $this->repository->shouldReceive('isAttachedToMessage')->andReturn(false);

        $this->assertTrue($this->service->canView($this->file(['is_attachment' => false, 'uploader_id' => 1]), 2));
    }

    public function test_prunes_old_unsent_attachments(): void
    {
        $this->configService->shouldReceive('getConfigValue')->with('file.pending_attachment_ttl_hours')->andReturn(24);
        $this->repository->shouldReceive('getPendingAttachmentIds')
            ->once()
            ->with(Mockery::on(fn ($before) => abs($before->getTimestamp() - now()->subHours(24)->getTimestamp()) < 5))
            ->andReturn([]);

        $this->assertSame(0, $this->service->prunePendingAttachments());
    }

    public function test_upload_removes_the_stored_file_when_the_record_cannot_be_created(): void
    {
        $path = storage_path('framework/testing/orphan_'.uniqid().'.png');
        @mkdir(dirname($path), 0777, true);
        file_put_contents($path, 'png');
        $service = Mockery::mock(FileService::class, [$this->repository, $this->configService, $this->userService])->makePartial();
        $service->shouldReceive('store')->andReturn(['error' => false, 'data' => ['filename' => 'orphan.png', 'extension' => 'png', 'size' => 1]]);
        $service->shouldReceive('getFullFilePathForWriting')->with('orphan.png')->andReturn($path);
        $this->userService->shouldReceive('getCurrentUser')->andReturn(new User(['id' => 1]));
        $this->repository->shouldReceive('create')->andThrow(new \RuntimeException('Unknown column'));

        try {
            $service->upload(UploadedFile::fake()->create('a.png'), ['is_attachment' => true]);
            $this->fail('The database error must not be swallowed.');
        } catch (\RuntimeException $exception) {
            $this->assertSame('Unknown column', $exception->getMessage());
        }

        $this->assertFileDoesNotExist($path);
    }
}
