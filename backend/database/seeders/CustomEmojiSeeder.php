<?php

namespace Database\Seeders;

use App\Models\CustomEmoji;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class CustomEmojiSeeder extends Seeder
{
    protected array $emots = [
        ['name' => 'wednesday', 'uploader_id' => 1, 'file_id' => 1],
        ['name' => 'trollface', 'uploader_id' => 1, 'file_id' => 2],
        ['name' => 'unbelievable', 'uploader_id' => 1, 'file_id' => 19],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach ($this->emots as $emot) {
            CustomEmoji::create($emot);
        }
    }
}
