<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class CustomEmoji extends Model
{
    protected $table = 'custom_emojis';

    protected $fillable = [
        'name',
        'file_id',
        'created_at',
        'updated_at'
    ];

    public function file() : HasOne
    {
        return $this->hasOne(File::class, 'id', 'file_id');
    }
}
