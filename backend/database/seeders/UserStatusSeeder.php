<?php

namespace Database\Seeders;

use App\Models\UserStatus;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class UserStatusSeeder extends Seeder
{
    protected array $statuses = [
        [
            'name' => 'Available',
            'file_id' => 3
        ],
        [
            'name' => 'AFK',
            'file_id' => 4
        ],
        [
            'name' => 'Busy',
            'file_id' => 5
        ],
        [
            'name' => 'Invisible',
            'file_id' => 6
        ],
        [
            'name' => 'Gone Pooping',
            'file_id' => 7
        ],
        [
            'name' => 'Gone Face Washing',
            'file_id' => 8
        ],
        [
            'name' => 'Offline',
            'file_id' => 9
        ]
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        UserStatus::insert($this->statuses);
    }
}
