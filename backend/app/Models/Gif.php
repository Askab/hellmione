<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Gif extends Model
{
    protected $fillable = [
        'external_id',
        'url',
        'tiny_url',
        'poster_url',
        'width',
        'height',
        'title',
        'slug',
    ];
}
