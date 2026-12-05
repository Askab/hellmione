<?php

namespace Database\Seeders;

use App\Models\ProfilePictureBorder;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ProfilePictureBorderSeeder extends Seeder
{
    protected array $data = [
        ['file_id' => 10, 'name' => 'Pride', 'author' => 'All CC0 Public Domain (Pixabay)'],
        ['file_id' => 11, 'name' => 'Balloons', 'author' => 'GDJ (Pixabay)'],
        ['file_id' => 12, 'name' => 'Handprints', 'author' => 'GDJ (Pixabay)'],
        ['file_id' => 13, 'name' => 'Flourish', 'author' => 'GDJ (Pixabay)'],
        ['file_id' => 14, 'name' => 'Animals', 'author' => 'GDJ (Pixabay)'],
        ['file_id' => 15, 'name' => 'Rainbow', 'author' => 'GDJ (Pixabay)'],
        ['file_id' => 16, 'name' => 'Lines', 'author' => 'GDJ (Pixabay)'],
        ['file_id' => 17, 'name' => 'White', 'author' => 'GDJ (Pixabay)'],

        ['file_id' => 20, 'name' => 'Sky Mages', 'author' => 'Ammadelch'],
        ['file_id' => 21, 'name' => 'Sea Water', 'author' => 'Ammadelch'],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        ProfilePictureBorder::insert($this->data);
    }
}
