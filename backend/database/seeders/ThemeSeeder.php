<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ThemeSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $defaultThemeJson =  file_get_contents( storage_path('defaults/themes/Default.json') );

        \App\Models\Theme::create([
            'name'  => 'Default',
            'data'  => $defaultThemeJson,
            'is_system' => true,
            'created_at' => now(),
            'updated_at' => now()
        ]);

        $rgbThemeJson =  file_get_contents( storage_path('defaults/themes/RGB.json') );

        \App\Models\Theme::create([
            'name'  => 'RGB',
            'data'  => $rgbThemeJson,
            'is_system' => true,
            'created_at' => now(),
            'updated_at' => now()
        ]);
    }
}
