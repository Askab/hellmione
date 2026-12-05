<?php

namespace Tests\Unit\Validators\Voice;

use App\Validators\Helpers\ValidatorHelper;
use App\Validators\Voice\VoiceValidator;
use Illuminate\Http\Request;
use Tests\TestCase;

class VoiceValidatorTest extends TestCase
{
    private VoiceValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new VoiceValidator(new ValidatorHelper());
    }

    // validateJoin

    public function test_validate_join_passes_with_valid_group_id(): void
    {
        $result = $this->validator->validateJoin(new Request(['group_id' => 1]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_join_fails_without_group_id(): void
    {
        $result = $this->validator->validateJoin(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_join_fails_when_group_id_is_zero(): void
    {
        $result = $this->validator->validateJoin(new Request(['group_id' => 0]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_join_fails_when_group_id_is_not_integer(): void
    {
        $result = $this->validator->validateJoin(new Request(['group_id' => 'abc']));

        $this->assertTrue($result['error']);
    }

    // validateLeave

    public function test_validate_leave_passes_with_group_id_and_user_id(): void
    {
        $result = $this->validator->validateLeave(new Request(['group_id' => 3, 'user_id' => 5]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_leave_fails_without_group_id(): void
    {
        $result = $this->validator->validateLeave(new Request(['user_id' => 5]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_leave_fails_without_user_id(): void
    {
        $result = $this->validator->validateLeave(new Request(['group_id' => 3]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_leave_fails_when_user_id_is_zero(): void
    {
        $result = $this->validator->validateLeave(new Request(['group_id' => 1, 'user_id' => 0]));

        $this->assertTrue($result['error']);
    }
}
