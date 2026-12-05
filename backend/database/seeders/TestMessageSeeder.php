<?php

namespace Database\Seeders;

use App\Models\Message;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class TestMessageSeeder extends Seeder
{
    protected int $maxMessages = 300;

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        //Message::factory()->count(300)->create();

        $group3Date = new \DateTime('-3 week');

        for($i = 1; $i <= $this->maxMessages; $i++) {

            Message::create([
                'user_id' => rand(1, 3) == 2 ? 1 : 3,
                'group_id' => 3,
                'reply_to_id' => null,
                'message' => $i . ' ' . fake()->text(rand(100, 700)),
                'created_at' => $group3Date->modify('+1 minute'),
                'updated_at' => $group3Date->modify('+1 minute'),
            ]);
        }

        for($groupId = 1; $groupId <= 2; $groupId++) {

            $date = new \DateTime('-1 week');

            for($i = 1; $i <= $this->maxMessages; $i++) {

                Message::create([
                    'user_id' => rand(1, 2),
                    'group_id' => $groupId,
                    'reply_to_id' => null,
                    'message' => $i . ' ' . fake()->text(rand(100, 700)),
                    'created_at' => $date->modify('+1 minute'),
                    'updated_at' => $date->modify('+1 minute'),
                ]);
            }
        }
    }
}
