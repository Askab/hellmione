<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UsersUsersConnection extends Model
{
    protected $table = 'users_users_connections';

    protected $fillable = [
        'requester_id',
        'receiver_id',
        'is_accepted',
        'created_at',
        'updated_at',
    ];
}
