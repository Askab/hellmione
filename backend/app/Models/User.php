<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use NotificationChannels\WebPush\HasPushSubscriptions;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    /** @use HasPushSubscriptions */
    use HasPushSubscriptions;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'html_name',
        'title',
        'status',
        'status_text',
        'last_group_id',
        'user_status_id',
        'email',
        'password',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $appends = [
        'received_friend_requests_number'
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /**
     * Get the user's full name.
     *
     * If the user has a specified HTML name, that will be returned. Otherwise, the user's name will be returned.
     *
     * @return string
     */
    public function name()
    {
        return $this->html_name ?? $this->name;
    }

    /**
     * Get the user's current status.
     *
     * @return \Illuminate\Database\Eloquent\Relations\BelongsTo
     */
    public function status(): BelongsTo
    {
        return $this->belongsTo(UserStatus::class, 'user_status_id' , 'id');
    }

    /**
     * Get the user's settings.
     *
     * @return \Illuminate\Database\Eloquent\Relations\HasOne
     */
    public function settings(): HasOne
    {
        return $this->hasOne(Settings::class);
    }

    public function settingsData() : \StdClass {

        return json_decode($this->settings()->first()?->settings ?? '{}');
    }

    public function profilePicture(): MorphOne {

        return $this->morphOne(ProfilePicture::class, 'profile_pictureable');
    }

    public function nameplate(): HasOne {

        return $this->hasOne(Nameplate::class);
    }

    public function coverPicture(): MorphOne {

        return $this->morphOne(CoverPicture::class, 'cover_pictureable');
    }

    public function favoriteGifs(): BelongsToMany {

        return $this->belongsToMany(
            Gif::class, 
            'users_gifs_connections', 
            'user_id', 
            'gif_id'
        );
    }

    public function files(): HasMany
    {
        return $this->messages()->whereHas('files');
    }

    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(Group::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class)
            ->with([
                'author.status',
                'author.profilePicture',
                'files'
            ]);
    }

    /**
     * Get the user's pending friend requests.
     *
     * @return \Illuminate\Support\Collection
     */
    public function pendingFriendRequests(): \Illuminate\Support\Collection
    {
        return $this->belongsToMany(User::class, 'users_users_connections', 'receiver_id', 'requester_id')
                    ->wherePivot('is_accepted', 0)
                    ->with(['status', 'profilePicture.border'])
                    ->get();
    }

    public function getReceivedFriendRequestsNumberAttribute(): int
    {
        return $this->belongsToMany(User::class, 'users_users_connections', 'receiver_id', 'requester_id')
                    ->wherePivot('is_accepted', 0)
                    ->count();
    }

    /**
     * Get the user's friends.
     *
     * @return \Illuminate\Support\Collection
     */
    public function friends(): \Illuminate\Support\Collection
    {
        $oneWay = $this->friendsAsRequester()
            ->with(['status', 'profilePicture.border'])
            ->get();

        $twoWay = $this->friendsAsReceiver()
            ->with(['status', 'profilePicture.border'])
            ->get();

        return $oneWay->merge($twoWay);
    }

    /**
     * Connections where I'm the requester
     */
    public function friendsAsRequester(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'users_users_connections', 'requester_id', 'receiver_id')
                    ->wherePivot('is_accepted', 1);
    }

    /**
     * Connections where I'm the receiver
     */
    public function friendsAsReceiver(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'users_users_connections', 'receiver_id', 'requester_id')
                    ->wherePivot('is_accepted', 1);
    }
}
