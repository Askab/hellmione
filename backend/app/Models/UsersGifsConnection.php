<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UsersGifsConnection extends Model
{
    protected $fillable = [
        'user_id',
        'gif_id',
    ];

    public function gif()
    {
        return $this->belongsTo(Gif::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
