<?php

namespace Database\Seeders;

use App\Models\Group;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class TestGroupSeeder extends Seeder
{
    protected array $groups = [
        ['name' => 'Hellfire Insanity Duo', 'title' => 'Lakótelep Dept.', 'description' => 'YEAHHH!', 'creator_id' => 2, 'type' => 2],
        ['name' => '#2 Group', 'description' => 'Doe Group', 'creator_id' => 1, 'type' => 1],
        ['name' => '#3 Group', 'description' => 'Gerald Group', 'creator_id' => 1, 'type' => 1],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach ($this->groups as $group) {
            Group::create($group);
        }
    }
}
