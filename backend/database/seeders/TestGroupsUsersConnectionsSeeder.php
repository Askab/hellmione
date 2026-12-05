<?php

namespace Database\Seeders;

use App\Models\GroupsUsersConnection;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class TestGroupsUsersConnectionsSeeder extends Seeder
{
    protected array $connections = [
        ['group_id' => 1, 'user_id' => 1],
        ['group_id' => 1, 'user_id' => 2],
        ['group_id' => 1, 'user_id' => 3],

        ['group_id' => 2, 'user_id' => 1],
        ['group_id' => 2, 'user_id' => 2],

        ['group_id' => 3, 'user_id' => 3],
        ['group_id' => 3, 'user_id' => 1, 'pinned_at' => 'now'],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach ($this->connections as $connection) {

            if(isset($connection['pinned_at'])) {
                $connection['pinned_at'] = now();
            }

            GroupsUsersConnection::create($connection);
        }
    }
}
