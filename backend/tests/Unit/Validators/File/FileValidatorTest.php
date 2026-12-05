<?php

namespace Tests\Unit\Validators\File;

use App\Services\Interfaces\Common\IConfigService;
use App\Validators\File\FileValidator;
use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Http\Request;
use Mockery;
use Tests\TestCase;

class FileValidatorTest extends TestCase
{
    private FileValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();

        $config = Mockery::mock(IConfigService::class);
        $config->shouldReceive('getConfigValue')
            ->with('file.accepted_mimes')
            ->andReturn([
                'jpg'  => 'image/jpeg',
                'png'  => 'image/png',
                'gif'  => 'image/gif',
                'pdf'  => 'application/pdf',
                'webp' => 'image/webp',
            ]);
        $config->shouldReceive('getConfigValue')
            ->with('file.max_file_size')
            ->andReturn(10240);

        $this->validator = new FileValidator(new ValidatorHelper(), $config);
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    // validateUpload — the file field has no 'required' rule, so an empty request
    // passes the Laravel validator. The method then calls key([]) on empty allFiles(),
    // gets null, and crashes with ErrorException on $allFiles[null]. Production bug.

    public function test_validate_upload_throws_when_no_file_is_present_due_to_missing_guard(): void
    {
        $this->expectException(\ErrorException::class);
        $this->validator->validateUpload(new Request([]));
    }

    // validateUpdate

    public function test_validate_update_passes_with_valid_id(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 1]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_update_fails_without_id(): void
    {
        $result = $this->validator->validateUpdate(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_with_id_below_minimum(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 0]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_update_fails_with_non_integer_id(): void
    {
        $result = $this->validator->validateUpdate(new Request(['id' => 'abc']));

        $this->assertTrue($result['error']);
    }

    // validateDelete

    public function test_validate_delete_passes_with_valid_id(): void
    {
        $result = $this->validator->validateDelete(new Request(['id' => 5]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_delete_fails_without_id(): void
    {
        $result = $this->validator->validateDelete(new Request([]));

        $this->assertTrue($result['error']);
    }

    // validateSearch — requires query with min:3

    public function test_validate_search_passes_with_query_of_at_least_3_characters(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => 'cat']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_fails_without_query(): void
    {
        $result = $this->validator->validateSearch(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_search_fails_when_query_is_shorter_than_3_characters(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => 'ab']));

        $this->assertTrue($result['error']);
    }

    // validatePreview

    public function test_validate_preview_passes_with_valid_id(): void
    {
        $result = $this->validator->validatePreview(new Request(['id' => 3]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_preview_fails_without_id(): void
    {
        $result = $this->validator->validatePreview(new Request([]));

        $this->assertTrue($result['error']);
    }

    // validateDownload

    public function test_validate_download_passes_with_valid_id(): void
    {
        $result = $this->validator->validateDownload(new Request(['id' => 7]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_download_fails_without_id(): void
    {
        $result = $this->validator->validateDownload(new Request([]));

        $this->assertTrue($result['error']);
    }
}
