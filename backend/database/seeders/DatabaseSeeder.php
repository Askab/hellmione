<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        //If the environment is production run the production seeders
        if (app()->environment('production')) {

            $this->call([

                // Basic seeders
                CustomEmojiSeeder::class,
                FileSeeder::class,
                UserStatusSeeder::class,
                ProfilePictureBorderSeeder::class,
                ThemeSeeder::class,
            ]);

        } elseif (app()->environment('local')){

            $this->call([
                // Test seeders
                TestUserSeeder::class,
                TestGroupSeeder::class,
                TestGroupsUsersConnectionsSeeder::class,
                TestMessageSeeder::class,
                TestProfilePictureSeeder::class,
                TestUserSettingsSeeder::class,
                TestUsersThemesConnectionsSeeder::class,
                TestFriendRequestSeeder::class,

                // Basic seeders
                CustomEmojiSeeder::class,
                FileSeeder::class,
                UserStatusSeeder::class,
                ProfilePictureBorderSeeder::class,
                ThemeSeeder::class,
            ]);
        }
    }
}
