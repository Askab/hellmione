<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GroupsUsersConnection extends Model
{
    protected $fillable = [
        'group_id',
        'user_id',
        'last_read_at',
        'joined_at',
        'created_at',
        'updated_at'
    ];
}
