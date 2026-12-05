<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class File extends Model
{
    protected $fillable = [
        'uploader_id',
        'name',
        'ext',
        'size',
        'created_at',
        'updated_at'
    ];

    public function uploader(): BelongsTo {
        
        return $this->belongsTo(User::class, 'uploader_id');
    }
}
