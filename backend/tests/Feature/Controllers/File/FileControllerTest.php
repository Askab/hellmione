<?php

namespace Tests\Feature\Controllers\File;

use App\Models\File as FileModel;
use App\Models\User;
use App\Services\Interfaces\File\IFileService;
use App\Validators\Interfaces\File\IFileValidator;
use Tests\TestCase;

class FileControllerTest extends TestCase
{
    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware();
        $this->user = User::factory()->make(['id' => 1]);
        $this->actingAs($this->user);
    }

    // download

    public function test_download_returns_400_on_validation_error(): void
    {
        $this->mock(IFileValidator::class)
            ->shouldReceive('validateDownload')
            ->andReturn(['error' => true, 'data' => ['messages' => ['id required']]]);

        $this->mock(IFileService::class);

        $response = $this->post('/file/download', []);

        $response->assertStatus(400);
    }

    public function test_download_returns_404_when_file_not_found_on_disk(): void
    {
        $fileModel = new FileModel();
        $fileModel->id = 1;
        $fileModel->name = 'missing.pdf';

        $this->mock(IFileValidator::class)
            ->shouldReceive('validateDownload')
            ->andReturn(['error' => false, 'data' => ['id' => 1]]);

        $fileServiceMock = $this->mock(IFileService::class);
        $fileServiceMock->shouldReceive('getById')->with(1)->andReturn($fileModel);
        $fileServiceMock->shouldReceive('getFullFilePathForReading')
            ->with($fileModel)
            ->andReturn('/nonexistent/path/missing.pdf');

        $response = $this->post('/file/download', ['id' => 1]);

        $response->assertStatus(404)->assertJsonPath('error', true);
    }

    // delete

    public function test_delete_returns_400_on_validation_error(): void
    {
        $this->mock(IFileValidator::class)
            ->shouldReceive('validateDelete')
            ->andReturn(['error' => true, 'data' => ['messages' => ['id required']]]);

        $this->mock(IFileService::class);

        $response = $this->post('/file/delete', []);

        $response->assertStatus(400);
    }

    public function test_delete_returns_success_when_file_is_deleted(): void
    {
        $fileModel = new FileModel();
        $fileModel->id = 3;
        $fileModel->name = 'doc.pdf';

        $this->mock(IFileValidator::class)
            ->shouldReceive('validateDelete')
            ->andReturn(['error' => false, 'data' => ['id' => 3]]);

        $fileServiceMock = $this->mock(IFileService::class);
        $fileServiceMock->shouldReceive('getById')->with(3)->andReturn($fileModel);
        $fileServiceMock->shouldReceive('delete')->with(3)->andReturn(true);

        $response = $this->post('/file/delete', []);

        $response->assertStatus(200)->assertJsonPath('error', false);
    }

    public function test_delete_returns_error_when_service_delete_fails(): void
    {
        $fileModel = new FileModel();
        $fileModel->id = 3;
        $fileModel->name = 'doc.pdf';

        $this->mock(IFileValidator::class)
            ->shouldReceive('validateDelete')
            ->andReturn(['error' => false, 'data' => ['id' => 3]]);

        $fileServiceMock = $this->mock(IFileService::class);
        $fileServiceMock->shouldReceive('getById')->with(3)->andReturn($fileModel);
        $fileServiceMock->shouldReceive('delete')->with(3)->andReturn(false);

        $response = $this->post('/file/delete', []);

        $response->assertStatus(200)->assertJsonPath('error', true);
    }
}
