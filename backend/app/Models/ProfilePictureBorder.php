<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ProfilePictureBorder extends Model
{
    protected $fillable = [
        'file_id',
        'name',
        'author',
    ];

    public function file() : HasOne {
        
        return $this->hasOne(File::class, 'id', 'file_id');
    }
}
