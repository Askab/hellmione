<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\UsersThemesConnection;

class TestUsersThemesConnectionsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        for($i = 1; $i < 6; $i++) {

            UsersThemesConnection::create([
                'user_id' => $i,
                'theme_id' => 1, // Default system theme
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now()
            ]);

            UsersThemesConnection::create([
                'user_id' => $i,
                'theme_id' => 2, // Default system theme
                'is_active' => false,
                'created_at' => now(),
                'updated_at' => now()
            ]);
        }
    }
}
