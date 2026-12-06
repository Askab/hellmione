<?php

namespace App\Services\Message;

use App\Enums\GroupTypeEnum;
use App\Models\Message;
use Illuminate\Support\Str;

/**
 * Title and text of a new-message notification: readable chips (@names, times, games),
 * "GIF" / "📎 2 attachments" for messages without text, the author in groups, and
 * "mentioned you" for mentions.
 */
final class MessagePushText
{
    public const MAX_LENGTH = 140;

    /**
     * @return array{title: string, body: string}
     */
    public static function for(Message $message, bool $mention): array
    {
        $author = $message->author?->name ?? 'Someone';
        $isConversation = (int) $message->group?->type === GroupTypeEnum::CONVERSATION->value;

        $text = MessageSearchText::build($message->message);
        if ($text === '' && ! empty($message->gif)) {
            $text = 'GIF';
        }
        if ($text === '') {
            $count = $message->relationLoaded('files') ? $message->files->count() : $message->files()->count();
            $text = $count > 1 ? "📎 {$count} attachments" : '📎 Attachment';
        }
        $text = Str::limit($text, self::MAX_LENGTH);

        $title = $isConversation ? $author : (string) ($message->group?->name ?: 'Group chat');
        $body = match (true) {
            $mention => "{$author} mentioned you: {$text}",
            $isConversation => $text,
            default => "{$author}: {$text}",
        };

        return ['title' => $title, 'body' => $body];
    }
}
