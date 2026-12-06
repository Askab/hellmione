<?php

namespace App\Models;

use Database\Factories\MessageFactory;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Support\Collection;

#[UseFactory(MessageFactory::class)]
class Message extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'type',
        'group_id',
        'reply_to_id',
        'message',
        'gif',
        'metadata',
        'created_at',
        'updated_at',
    ];

    protected $casts = [
        'metadata' => 'array',
        'gif' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    protected $appends = [
        'clean_content',
        'created_unix_timestamp',
    ];

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class, 'group_id');
    }

    public function files(): HasManyThrough
    {
        return $this->hasManyThrough(
            File::class,
            MessagesFilesConnection::class,

            'message_id',
            'id',
            'id',
            'file_id'
        );
    }

    public function pins(): HasMany
    {
        return $this->hasMany(MessagePinnedItem::class);
    }

    public function reactions(): HasMany
    {
        return $this->hasMany(MessageReaction::class);
    }

    public function reactionsGroupedByEmoji(): HasMany
    {

        return $this->reactions()
            ->selectRaw('BINARY emoji as emoji, COUNT(*) as count')
            ->groupBy(\DB::raw('BINARY emoji'))
            ->orderBy('message_reactions.created_at', 'asc');
    }

    /**
     * Kik reagáltak egy adott emoji-val
     */
    public function reactionUsers(string $emoji): Collection
    {
        return $this->reactions()
            ->whereRaw('BINARY emoji = ?', [$emoji])
            ->with('user:id,name')
            ->get()
            ->pluck('user');
    }

    public function reactionsToArray(): array
    {
        $grouped = $this->reactionsGroupedByEmoji()->get();

        return collect($grouped)
            ->map(function ($reaction) {
                return [
                    'emoji' => $reaction->emoji,
                    'count' => $reaction->count,
                    'users' => $this->reactionUsers($reaction->emoji)
                        ->pluck('name'), // vagy avatar, id
                ];
            })
            ->toArray();
    }

    public function mentions(): HasMany
    {
        return $this->hasMany(MessageMention::class);
    }

    public function replyTo(): BelongsTo
    {
        return $this->belongsTo(Message::class, 'reply_to_id');
    }

    public function getCleanContentAttribute(): string
    {
        if ($this->message != null && $this->message != '') {
            // Custom emoticons show as their :name: (alt text) in previews and notifications
            $withEmoticons = preg_replace('/<img\b[^>]*\balt="([^"]*)"[^>]*>/i', '$1', $this->message);

            return str_replace('&nbsp;', ' ', strip_tags($withEmoticons));
        }

        return '';
    }

    /**
     * Create a new factory instance for the model.
     */
    protected static function newFactory()
    {
        return MessageFactory::new();
    }

    public function getCreatedUnixTimestampAttribute(): string
    {
        return $this->created_at->getTimestamp();
    }
}
