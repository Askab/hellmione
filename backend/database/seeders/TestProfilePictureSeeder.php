<?php

namespace Database\Seeders;

use App\Models\Group;
use App\Models\ProfilePicture;
use App\Models\User;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class TestProfilePictureSeeder extends Seeder
{
    protected array $data = [
        ['file_id' => 18, 'profile_pictureable_type' => User::class, 'profile_pictureable_id' => 1, 'profile_picture_border_id' => 0],
        ['file_id' => 18, 'profile_pictureable_type' => User::class, 'profile_pictureable_id' => 2, 'profile_picture_border_id' => 0],
        ['file_id' => 18, 'profile_pictureable_type' => User::class, 'profile_pictureable_id' => 3, 'profile_picture_border_id' => 0],
        ['file_id' => 18, 'profile_pictureable_type' => User::class, 'profile_pictureable_id' => 4, 'profile_picture_border_id' => 0],
        ['file_id' => 18, 'profile_pictureable_type' => User::class, 'profile_pictureable_id' => 5, 'profile_picture_border_id' => 0],

        ['file_id' => 18, 'profile_pictureable_type' => Group::class, 'profile_pictureable_id' => 1, 'profile_picture_border_id' => 0],
        ['file_id' => 18, 'profile_pictureable_type' => Group::class, 'profile_pictureable_id' => 2, 'profile_picture_border_id' => 0],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        ProfilePicture::insert($this->data);
    }
}
