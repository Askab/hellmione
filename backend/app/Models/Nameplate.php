<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Banner image shown behind the user's name in the chat (like Discord's nameplate).
 * One per user.
 */
class Nameplate extends Model
{
    protected $fillable = [
        'user_id',
        'file_id',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function file(): BelongsTo
    {
        return $this->belongsTo(File::class);
    }
}
