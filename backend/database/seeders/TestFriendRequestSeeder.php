<?php

namespace Database\Seeders;

use App\Models\UsersUsersConnection;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class TestFriendRequestSeeder extends Seeder
{


    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $data = [
            [
                'requester_id' => 1, //John Doe
                'receiver_id' => 2, // Adrel Hiranda
                'is_accepted' => true,
                'created_at' => now(),
                'updated_at' => now()
            ],
            [
                'requester_id' => 3, //Gerald
                'receiver_id' => 1, //John Doe
                'is_accepted' => true,
                'created_at' => now(),
                'updated_at' => now()
            ],
            [
                'requester_id' => 2, //Adrel Hiranda
                'receiver_id' => 3, //Gerald
                'is_accepted' => false,
                'created_at' => now(),
                'updated_at' => now()
            ],
            [
                'requester_id' => 4, //Morticia
                'receiver_id' => 1, //John Doe
                'is_accepted' => false,
                'created_at' => now(),
                'updated_at' => now()
            ]
        ];

        UsersUsersConnection::insert($data);
    }
}
