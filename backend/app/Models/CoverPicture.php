<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class CoverPicture extends Model
{
    protected $fillable = [
        'file_id',
        'cover_pictureable_id',
        'cover_pictureable_type',
        'profile_picture_border_id',
        'created_at',
        'updated_at'
    ];

    public function cover_pictureable(): MorphTo {

        return $this->morphTo();
    }
}
