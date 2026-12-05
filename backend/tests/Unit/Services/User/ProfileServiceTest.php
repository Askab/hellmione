<?php

namespace Tests\Unit\Services\User;

use App\Models\CoverPicture;
use App\Models\File;
use App\Models\ProfilePicture;
use App\Models\User;
use App\Services\Common\HtmlSanitizerService;
use App\Services\Interfaces\Common\ICoverPictureService;
use App\Services\Interfaces\Common\IProfilePictureService;
use App\Services\Interfaces\File\IFileService;
use App\Services\Interfaces\User\IUserService;
use App\Services\User\ProfileService;
use Illuminate\Http\UploadedFile;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class ProfileServiceTest extends TestCase
{
    private MockInterface $userService;

    private MockInterface $fileService;

    private MockInterface $profilePictureService;

    private MockInterface $coverPictureService;

    private ProfileService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->userService = Mockery::mock(IUserService::class);
        $this->fileService = Mockery::mock(IFileService::class);
        $this->profilePictureService = Mockery::mock(IProfilePictureService::class);
        $this->coverPictureService = Mockery::mock(ICoverPictureService::class);

        $this->service = new ProfileService(
            $this->userService,
            $this->fileService,
            $this->profilePictureService,
            $this->coverPictureService,
            new HtmlSanitizerService,
        );
    }

    /**
     * A user whose relations are already set, so load() does not hit the database.
     */
    private function user(int $coverFileId = 0, int $borderId = 0): User
    {
        $user = Mockery::mock(User::class)->makePartial();
        $user->forceFill(['id' => 3]);
        $user->shouldReceive('load')->andReturnSelf();
        $user->setRelation('coverPicture', $coverFileId ? (new CoverPicture)->forceFill(['file_id' => $coverFileId]) : null);
        $user->setRelation('profilePicture', (new ProfilePicture)->forceFill(['file_id' => 18, 'profile_picture_border_id' => $borderId]));

        return $user;
    }

    private function file(int $id): File
    {
        return (new File)->forceFill(['id' => $id]);
    }

    public function test_get_profile_returns_null_for_unknown_user(): void
    {
        $this->userService->shouldReceive('getById')->with(99)->andReturn(null);

        $this->assertNull($this->service->getProfile(99));
    }

    public function test_update_profile_sanitizes_name_and_keeps_cover_picture(): void
    {
        $this->userService->shouldReceive('getById')->with(3)->andReturn($this->user(coverFileId: 22));
        $this->userService->shouldReceive('update')
            ->once()
            ->with(3, [
                'name' => '<b>Santy</b>',
                'title' => 'Lowcost Dev',
                'status_text' => null,
                'profile_picture_border_id' => 2,
                'cover_picture_id' => 22,
            ])
            ->andReturn(true);

        $this->assertTrue($this->service->updateProfile(3, [
            'name' => '<b onclick="x()">Santy</b><script>alert(1)</script>',
            'title' => 'Lowcost Dev',
            'profile_picture_border_id' => 2,
        ]));
    }

    public function test_update_profile_without_cover_does_not_send_cover_id(): void
    {
        $this->userService->shouldReceive('getById')->andReturn($this->user(coverFileId: 0));
        $this->userService->shouldReceive('update')
            ->once()
            ->with(3, Mockery::on(fn (array $data) => ! array_key_exists('cover_picture_id', $data)
                && $data['profile_picture_border_id'] === 0))
            ->andReturn(true);

        $this->assertTrue($this->service->updateProfile(3, ['name' => 'Santy']));
    }

    public function test_update_profile_returns_false_for_unknown_user(): void
    {
        $this->userService->shouldReceive('getById')->andReturn(null);
        $this->userService->shouldNotReceive('update');

        $this->assertFalse($this->service->updateProfile(3, ['name' => 'Santy']));
    }

    public function test_set_profile_picture_uploads_through_file_service_and_keeps_border(): void
    {
        $image = Mockery::mock(UploadedFile::class);
        $this->fileService->shouldReceive('upload')->once()->with($image)->andReturn($this->file(40));
        $this->userService->shouldReceive('getById')->andReturn($this->user(borderId: 5));
        $this->profilePictureService->shouldReceive('refresh')
            ->once()
            ->with([
                'file_id' => 40,
                'profile_pictureable_id' => 3,
                'profile_pictureable_type' => User::class,
                'profile_picture_border_id' => 5,
            ])
            ->andReturn(true);

        $this->assertTrue($this->service->setProfilePicture(3, $image));
    }

    public function test_set_profile_picture_returns_false_when_upload_fails(): void
    {
        $this->fileService->shouldReceive('upload')->andReturn(null);
        $this->profilePictureService->shouldNotReceive('refresh');

        $this->assertFalse($this->service->setProfilePicture(3, Mockery::mock(UploadedFile::class)));
    }

    public function test_set_cover_picture_uploads_through_file_service(): void
    {
        $image = Mockery::mock(UploadedFile::class);
        $this->fileService->shouldReceive('upload')->once()->with($image)->andReturn($this->file(41));
        $this->coverPictureService->shouldReceive('refresh')
            ->once()
            ->with(['file_id' => 41, 'cover_pictureable_id' => 3, 'cover_pictureable_type' => User::class])
            ->andReturn(true);

        $this->assertTrue($this->service->setCoverPicture(3, $image));
    }

    public function test_set_cover_picture_returns_false_when_upload_fails(): void
    {
        $this->fileService->shouldReceive('upload')->andReturn(null);
        $this->coverPictureService->shouldNotReceive('refresh');

        $this->assertFalse($this->service->setCoverPicture(3, Mockery::mock(UploadedFile::class)));
    }
}
