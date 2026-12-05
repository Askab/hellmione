<?php

namespace Database\Seeders;

use App\Models\Settings;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class TestUserSettingsSeeder extends Seeder
{
    protected array $data = [
        [
            'user_id' => 1,
            'settings' => '{"isMuted":"0", "isDeafened":"0"}'
        ],
        [
            'user_id' => 2,
            'settings' => '{"isMuted":"0", "isDeafened":"0"}'
        ],
        [
            'user_id' => 3,
            'settings' => '{"isMuted":"0", "isDeafened":"0"}'
        ],
        [
            'user_id' => 4,
            'settings' => '{"isMuted":"0", "isDeafened":"0"}'
        ],
        [
            'user_id' => 5,
            'settings' => '{"isMuted":"0", "isDeafened":"0"}'
        ],
        [
            'user_id' => 6,
            'settings' => '{"isMuted":"0", "isDeafened":"0"}'
        ],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        Settings::insert($this->data);
    }
}
