<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class TestUserSeeder extends Seeder
{
    protected array $users = [
        [
            'name' => 'John Doe', 
            'html_name' => '<span style="color: orange;">John Doe</span>',
            'title' => 'Heir Of Fire', 
            'email' => 'john@world.com', 
            'password' => 'jd12345LoL',
            'status_text' => 'I am a Heir of Fire!!!',
            'user_status_id' => 6
        ],
        [
            'name' => 'Adrell Hiranda',
            'html_name' => '<span style="color: red;">Adrell Hiranda</span>',
            'title' => 'Chaos Mistress', 
            'email' => 'waddams@world.com', 
            'password' => 'wa12345LoL',
            'status_text' => 'I am a Chaos Mistress, Biatch',
            'user_status_id' => 6
        ],
        [
            'name' => 'Gerald',
            'html_name' => '<span style="color: blue;">Gerald</span>',
            'title' => 'Lazy', 
            'email' => 'gerald@world.com', 
            'password' => 'wa12345LoL',
            'status_text' => 'I am DUMB!',
            'user_status_id' => 6
        ],
        [
            'name' => 'Morticia Addams',
            'html_name' => '<span style="color: white;">Morticia</span>',
            'title' => 'Serious', 
            'email' => 'morticia@world.com', 
            'password' => 'ma12345LoL',
            'status_text' => 'Be careful, Wednesday!',
            'user_status_id' => 6
        ],
        [
            'name' => 'Gomez Addams',
            'html_name' => '<span style="color: aqua;">Gomez</span>',
            'title' => 'Funny', 
            'email' => 'gomez@world.com', 
            'password' => 'ga12345LoL',
            'status_text' => 'Life is cool!',
            'user_status_id' => 6
        ]
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach ($this->users as $user) {
            \App\Models\User::factory()->create($user);
        }
    }
}
