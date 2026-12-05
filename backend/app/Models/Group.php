<?php

namespace App\Models;

use App\Enums\GroupTypeEnum;
use App\Enums\UserStatusesEnum;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphOne;

class Group extends Model
{
    protected $fillable = [
        'creator_id',
        'name',
        'title',
        'description',
        'type'
    ];

    protected $appends = [
        'display_name',
        'display_title',
        'display_profile_picture',
        'read_by_users',
    ];

    protected $otherUser = null;

    public function profilePicture(): MorphOne {

        return $this->morphOne(ProfilePicture::class, 'profile_pictureable');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'creator_id');
    }

    public function members() : BelongsToMany
    {
        return $this->belongsToMany(
            User::class,
            GroupsUsersConnection::class,
            'group_id',
            'user_id'
            )
            ->withPivot('last_read_at')
            ->withPivot('last_deleted_at')
            // Rendezés: Először az aktívak (1, 2, 3, 5, 6), utána az Invisible (4) és Offline (7)
            ->orderByRaw("
                CASE 
                    WHEN users.user_status_id IN (?, ?, ?, ?, ?) THEN 1                 -- Aktívak előre
                    WHEN users.user_status_id = ? OR users.user_status_id = ? THEN 2    -- Invisible és Offline a végére/közepére
                    ELSE 3 
                END ASC
            ", [
                UserStatusesEnum::AVAILABLE->value, 
                UserStatusesEnum::AFK->value, 
                UserStatusesEnum::BUSY->value,
                UserStatusesEnum::GONE_POOPING->value, 
                UserStatusesEnum::GONE_FACE_WASHING->value,

                UserStatusesEnum::INVISIBLE->value, 
                UserStatusesEnum::OFFLINE->value
            ])
            // Másodlagos rendezés (opcionális): pl. név szerint ábécé sorrendben a csoportokon belül
            ->orderBy('users.name', 'asc')
            ->with('status')
            ->withPivot('muted_until');
    }

    public function otherUser()
    {
        return $this->members
                ->where('id', '!=', auth()->id())
                ->first();
    }

    public function getReadByUsersAttribute()
    {
        $lastMessage = $this->latestMessage;

        if (!$lastMessage) {
            return collect();
        }

        return $this->members
                    ->filter(function($user) use ($lastMessage) {
                        return $user->pivot->last_read_at 
                            && $user->pivot->last_read_at >= $lastMessage->created_at
                            && $user->id !== auth()->id();
                    });
    }

    public function isGroupChat(): bool
    {
        return $this->type == GroupTypeEnum::GROUP->value ? true : false;
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class)
            ->orderBy('created_at', 'desc')
            ->take(config('pagination.messages.per-request'));
    }

    public function files(): HasManyThrough
    {
        return $this->hasManyThrough(File::class, Message::class);
    }

    public function messagesForUser(User $user): Collection 
    {
        return $this->hasMany(Message::class)
        ->join('groups_users_connections as guc', function ($join) use ($user) {
            $join->on('messages.group_id', '=', 'guc.group_id')
                 ->where('guc.user_id', $user->id);
        })
        ->where(function ($query) {
            $query->whereNull('guc.last_deleted_at')
                  ->orWhereColumn('messages.created_at', '>', 'guc.last_deleted_at');
        })
        ->orderByDesc('messages.created_at')
        ->select('messages.*')
        ->take(config('pagination.messages.per-request'))
        ->get();
    }

    public function latestMessage(): HasOne
    {
        $lastDeletedAt = $this->members()
            ->where('user_id', auth()->id())
            ->value('last_deleted_at');

        if ($lastDeletedAt === null) {
            return $this->hasOne(Message::class)
                ->orderBy('created_at', 'desc');
        }

        return $this->hasOne(Message::class)
            ->where('messages.created_at', '>', $lastDeletedAt)
            ->orderBy('created_at', 'desc');
    }

    public function getDisplayNameAttribute(): string
    {
        // If it's a private chat
        if ($this->type == GroupTypeEnum::CONVERSATION->value) {

            if($this->otherUser == null) {
                $this->otherUser = $this->otherUser();
            }

            return $this->otherUser?->html_name ?? $this->otherUser?->name ?? 'Private chat';
        }

        return $this->name ?? 'Group chat';
    }

    public function getDisplayTitleAttribute(): string
    {
        // If it's a private chat
        if ($this->type == GroupTypeEnum::CONVERSATION->value) {

            if($this->otherUser == null) {
                $this->otherUser = $this->otherUser();
            }

            return $this->otherUser?->title ?? '';
        }

        return $this->title ?? '';
    }

    public function getDisplayProfilePictureAttribute(){

        // If it's a private chat
        if ($this->type == GroupTypeEnum::CONVERSATION->value) {

            if($this->otherUser == null) {
                $this->otherUser = $this->otherUser();
            }

            return $this->otherUser?->profilePicture->load('border') ?? null;

        } else {
            
            return $this->profilePicture()
                ->where('profile_pictureable_id', $this->id)
                ->where('profile_pictureable_type', 'App\Models\Group')
                ->get()
                ->first() ?? null;
        }
    }
}