<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MessagesFilesConnection extends Model
{
    protected $fillable = [
        'message_id',
        'file_id',
    ];
}
