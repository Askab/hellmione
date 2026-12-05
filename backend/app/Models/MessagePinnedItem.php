<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MessagePinnedItem extends Model
{
    protected $fillable = [
        'message_id',
        'group_id',
        'user_id',
    ];

    public function message(): BelongsTo
    {
        return $this->belongsTo(Message::class);
    }

    public function pinnedBy()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
