<?php

namespace Tests\Unit\Services\Customize;

use App\Models\File;
use App\Models\Nameplate;
use App\Repositories\Interfaces\Customize\INameplateRepository;
use App\Services\Customize\NameplateService;
use App\Services\Interfaces\File\IFileService;
use Illuminate\Http\UploadedFile;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class NameplateServiceTest extends TestCase
{
    private MockInterface $repository;

    private MockInterface $fileService;

    private NameplateService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = Mockery::mock(INameplateRepository::class);
        $this->fileService = Mockery::mock(IFileService::class);
        $this->service = new NameplateService($this->repository, $this->fileService);
    }

    private function file(int $id): File
    {
        return (new File)->forceFill(['id' => $id]);
    }

    private function nameplate(int $id, int $userId, int $fileId): Nameplate
    {
        return (new Nameplate)->forceFill(['id' => $id, 'user_id' => $userId, 'file_id' => $fileId]);
    }

    public function test_set_for_user_uploads_through_file_service_and_saves_nameplate(): void
    {
        $image = Mockery::mock(UploadedFile::class);
        $saved = $this->nameplate(1, 3, 20);
        $this->fileService->shouldReceive('upload')->once()->with($image)->andReturn($this->file(20));
        $this->repository->shouldReceive('getByUserId')->with(3)->andReturn(null);
        $this->repository->shouldReceive('refreshForUser')->once()->with(3, 20)->andReturn($saved);
        $this->fileService->shouldNotReceive('delete');

        $this->assertSame($saved, $this->service->setForUser(3, $image));
    }

    public function test_set_for_user_deletes_previous_image(): void
    {
        $this->fileService->shouldReceive('upload')->andReturn($this->file(21));
        $this->repository->shouldReceive('getByUserId')->with(3)->andReturn($this->nameplate(1, 3, 20));
        $this->repository->shouldReceive('refreshForUser')->with(3, 21)->andReturn($this->nameplate(1, 3, 21));
        $this->fileService->shouldReceive('delete')->once()->with(20)->andReturn(true);

        $this->service->setForUser(3, Mockery::mock(UploadedFile::class));
    }

    public function test_set_for_user_returns_null_and_keeps_old_nameplate_when_upload_fails(): void
    {
        $this->fileService->shouldReceive('upload')->andReturn(null);
        $this->repository->shouldNotReceive('refreshForUser');
        $this->fileService->shouldNotReceive('delete');

        $this->assertNull($this->service->setForUser(3, Mockery::mock(UploadedFile::class)));
    }

    public function test_remove_for_user_deletes_record_and_image(): void
    {
        $this->repository->shouldReceive('getByUserId')->with(3)->andReturn($this->nameplate(8, 3, 20));
        $this->repository->shouldReceive('delete')->once()->with(8)->andReturn(true);
        $this->fileService->shouldReceive('delete')->once()->with(20)->andReturn(true);

        $this->assertTrue($this->service->removeForUser(3));
    }

    public function test_remove_for_user_returns_false_when_user_has_no_nameplate(): void
    {
        $this->repository->shouldReceive('getByUserId')->with(3)->andReturn(null);
        $this->repository->shouldNotReceive('delete');
        $this->fileService->shouldNotReceive('delete');

        $this->assertFalse($this->service->removeForUser(3));
    }

    public function test_remove_for_user_keeps_image_when_record_delete_fails(): void
    {
        $this->repository->shouldReceive('getByUserId')->andReturn($this->nameplate(8, 3, 20));
        $this->repository->shouldReceive('delete')->andReturn(false);
        $this->fileService->shouldNotReceive('delete');

        $this->assertFalse($this->service->removeForUser(3));
    }

    public function test_get_by_user_id_delegates_to_repository(): void
    {
        $nameplate = $this->nameplate(1, 3, 20);
        $this->repository->shouldReceive('getByUserId')->with(3)->andReturn($nameplate);

        $this->assertSame($nameplate, $this->service->getByUserId(3));
    }
}
