<?php

namespace App\Http\Resources;

use App\Enums\MessageTypeEnum;
use App\Models\Message;
use App\Services\Interfaces\Common\IHtmlSanitizerService;
use App\Validators\Emoji\GifPayload;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/**
 * A chat message. `html` is sanitized; legacy rich content (CKEditor) is kept.
 * Expects `author.profilePicture.border`, `author.nameplate`, `files`, `replyTo.author` loaded.
 *
 * @mixin Message
 */
class MessageResource extends JsonResource
{
    /**
     * Relations to load for a complete message.
     */
    public const RELATIONS = ['author.profilePicture.border', 'author.nameplate', 'files', 'replyTo.author', 'reactions.user', 'pins', 'mentions'];

    private const TYPES = [
        MessageTypeEnum::NORMAL->value => 'message',
        MessageTypeEnum::JOINED->value => 'joined',
        MessageTypeEnum::LEFT->value => 'left',
        MessageTypeEnum::KICKED->value => 'kicked',
    ];

    public function toArray(Request $request): array
    {
        $reply = $this->relationLoaded('replyTo') ? $this->replyTo : null;

        return [
            'id' => $this->id,
            'group_id' => $this->group_id,
            'type' => self::TYPES[(int) $this->type] ?? 'message',
            'html' => app(IHtmlSanitizerService::class)->sanitizeRich($this->message ?? ''),
            'author' => $this->relationLoaded('author') && $this->author
                ? new UserSummaryResource($this->author)
                : null,
            'is_own' => $request->user()?->id === $this->user_id,
            // Named, @everyone, or @here while I was online
            'mentions_me' => $this->relationLoaded('mentions') && $this->mentions->contains('mentioned_user_id', $request->user()?->id),
            'reply_to' => $reply ? [
                'id' => $reply->id,
                'author_name' => $reply->relationLoaded('author') ? $reply->author?->name : null,
                'text' => Str::limit($this->plainText($reply->clean_content), 120),
            ] : null,
            // A GIF from the picker (video), shown under the text
            'gif' => is_array($this->gif) ? GifPayload::only($this->gif) : null,
            'files' => $this->relationLoaded('files')
                ? AttachmentResource::collection($this->files)->resolve($request)
                : [],
            'reactions' => $this->reactionSummary($request),
            'pinned' => $this->relationLoaded('pins') && $this->pins->isNotEmpty(),
            'created_at' => $this->created_at?->toIso8601String(),
            'edited' => $this->updated_at !== null && $this->created_at !== null
                && $this->updated_at->gt($this->created_at->copy()->addSecond()),
        ];
    }

    private function plainText(string $text): string
    {
        return trim(html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }

    /**
     * Reactions grouped by emoji in the order they were first added:
     * [{ emoji, count, me, users: [first 10 names] }]
     */
    private function reactionSummary(Request $request): array
    {
        if (! $this->relationLoaded('reactions')) {
            return [];
        }

        $userId = $request->user()?->id;

        return $this->reactions
            ->sortBy('id')
            ->groupBy('emoji')
            ->map(fn ($reactions, $emoji) => [
                'emoji' => (string) $emoji,
                'count' => $reactions->count(),
                'me' => $reactions->contains('user_id', $userId),
                'users' => $reactions->take(10)->map(fn ($reaction) => $reaction->user?->name)->filter()->values(),
            ])
            ->values()
            ->all();
    }
}
