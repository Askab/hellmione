<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UsersThemesConnection extends Model
{
    protected $fillable = [
        'user_id',
        'theme_id',
        'is_active',
        'created_at',
        'updated_at'
    ];

    public $timestamps = true;

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function theme()
    {
        return $this->belongsTo(Theme::class);
    }
}
