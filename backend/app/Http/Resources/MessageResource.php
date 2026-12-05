<?php

namespace App\Http\Resources;

use App\Enums\MessageTypeEnum;
use App\Models\Message;
use App\Services\Interfaces\Common\IHtmlSanitizerService;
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
            'reply_to' => $reply ? [
                'id' => $reply->id,
                'author_name' => $reply->relationLoaded('author') ? $reply->author?->name : null,
                'text' => Str::limit($this->plainText($reply->clean_content), 120),
            ] : null,
            'files' => $this->relationLoaded('files')
                ? $this->files->map(fn ($file) => [
                    'id' => $file->id,
                    'name' => basename($file->name),
                    'ext' => $file->ext,
                    'size_kb' => (float) $file->size,
                    'url' => FileUrl::for($file->id),
                ])->values()
                : [],
            'created_at' => $this->created_at?->toIso8601String(),
            'edited' => $this->updated_at !== null && $this->created_at !== null
                && $this->updated_at->gt($this->created_at->copy()->addSecond()),
        ];
    }

    private function plainText(string $text): string
    {
        return trim(html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }
}
