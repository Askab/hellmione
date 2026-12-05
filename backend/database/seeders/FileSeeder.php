<?php

namespace Database\Seeders;

use App\Models\File;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class FileSeeder extends Seeder
{
    protected array $files = [
        ['name' => 'system/reactions/wednesday.webp', 'uploader_id' => 1, 'ext' => 'webp'],  //1
        ['name' => 'system/reactions/trollface.png', 'uploader_id' => 1, 'ext' => 'png'],    //2

        //Status icons
        ['name' => 'system/statuses/available.png', 'uploader_id' => 1, 'ext' => 'png'],   //3
        ['name' => 'system/statuses/afk.png', 'uploader_id' => 1, 'ext' => 'png'],         //4
        ['name' => 'system/statuses/busy.png', 'uploader_id' => 1, 'ext' => 'png'],        //5
        ['name' => 'system/statuses/invisible.png', 'uploader_id' => 1, 'ext' => 'png'],   //6
        ['name' => 'system/statuses/gone-pooping.png', 'uploader_id' => 1, 'ext' => 'png'], //7
        ['name' => 'system/statuses/gone-face-washing.png', 'uploader_id' => 1, 'ext' => 'png'], //8
        ['name' => 'system/statuses/offline.png', 'uploader_id' => 1, 'ext' => 'png'],     //9

        //Profile picture borders
        ['name' => 'system/profile-picture-borders/pixabay-all_cc0_public_domain-pride-circle.png', 'uploader_id' => 1, 'ext' => 'png'], //10
        ['name' => 'system/profile-picture-borders/pixabay-gdj-balloons-circle.png', 'uploader_id' => 1, 'ext' => 'png'], //11
        ['name' => 'system/profile-picture-borders/pixabay-gdj-handprints-cricle.png', 'uploader_id' => 1, 'ext' => 'png'], //12
        ['name' => 'system/profile-picture-borders/pixabay-gdj-flourish-circle.png', 'uploader_id' => 1, 'ext' => 'png'], //13
        ['name' => 'system/profile-picture-borders/pixabay-gdj-animals-circle.png', 'uploader_id' => 1, 'ext' => 'png'], //14
        ['name' => 'system/profile-picture-borders/pixabay-gdj-rainbow-circle.png', 'uploader_id' => 1, 'ext' => 'png'], //15
        ['name' => 'system/profile-picture-borders/pixabay-gdj-lines-circle.png', 'uploader_id' => 1, 'ext' => 'png'], //16
        ['name' => 'system/profile-picture-borders/white-circle.png', 'uploader_id' => 1, 'ext' => 'png'], //17

        //Default Profile Picture
        ['name' => 'system/profile-pictures/default-profile-picture.png', 'uploader_id' => 1, 'ext' => 'png'], //18

        ['name' => 'system/reactions/unbelievable.png', 'uploader_id' => 1, 'ext' => 'png'],    //19

        //Custom profile picture borders
        ['name' => 'system/profile-picture-borders/sky-mages-frame-ammadelch.png', 'uploader_id' => 1, 'ext' => 'png'],    //20
        ['name' => 'system/profile-picture-borders/sea-water-frame-ammadelch.png', 'uploader_id' => 1, 'ext' => 'png'],    //21

        //Default Cover Picture
        ['name' => 'system/cover-pictures/Gemini_Generated_Default_Cover.png', 'uploader_id' => 1, 'ext' => 'png'], //22
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach ($this->files as $file) {
            File::create($file);
        }
    }
}
