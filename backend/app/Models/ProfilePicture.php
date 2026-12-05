<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class ProfilePicture extends Model
{
    protected $fillable = [
        'file_id',
        'profile_pictureable_id',
        'profile_pictureable_type',
        'profile_picture_border_id',
        'created_at',
        'updated_at'
    ];

    public function profile_pictureable(): MorphTo {

        return $this->morphTo();
    }

    public function border() : BelongsTo {

        return $this->belongsTo(
            ProfilePictureBorder::class, 
                'profile_picture_border_id', 
                'id'
        );
    }
}
