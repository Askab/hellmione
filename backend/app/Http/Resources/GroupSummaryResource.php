<?php

namespace App\Http\Resources;

use App\Enums\GroupTypeEnum;
use App\Models\Group;
use App\Models\Message;
use App\Models\User;
use App\Services\Interfaces\Common\IHtmlSanitizerService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/**
 * A group in the sidebar. Private conversations are shown as the other member.
 * Expects `members.profilePicture`, `members.nameplate`, `profilePicture` and `latestMessage.author` loaded,
 * plus the counts/pivot columns of GroupRepository::getGroupPreparedBuilder().
 *
 * @mixin Group
 */
class GroupSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isConversation = (int) $this->type === GroupTypeEnum::CONVERSATION->value;
        $other = $isConversation ? $this->otherMember($request->user()?->id) : null;
        $sanitizer = app(IHtmlSanitizerService::class);
        $latest = $this->relationLoaded('latestMessage') ? $this->latestMessage : null;

        $nameHtml = $isConversation
            ? ($other ? ($other->html_name ?? e($other->name)) : 'Private chat')
            : e($this->name ?? 'Group chat');

        return [
            'id' => $this->id,
            'type' => $isConversation ? 'conversation' : 'group',
            'name' => $isConversation ? ($other?->name ?? 'Private chat') : $this->name,
            'name_html' => $sanitizer->sanitizeInline($nameHtml),
            'title' => $isConversation ? $other?->title : $this->title,
            'avatar_url' => FileUrl::for($isConversation
                ? $other?->profilePicture?->file_id
                : ($this->relationLoaded('profilePicture') ? $this->profilePicture?->file_id : null)),
            // Conversations show the other user's nameplate behind the row (like the member list)
            'nameplate_url' => $other && $other->relationLoaded('nameplate') ? FileUrl::for($other->nameplate?->file_id) : null,
            'other_user_id' => $other?->id,
            'member_count' => (int) ($this->members_count ?? $this->members?->count() ?? 0),
            'unread_count' => (int) ($this->unread_count ?? 0),
            'unread_mentions_count' => (int) ($this->unread_mentions_count ?? 0),
            // Where my unread messages start ("New messages" line)
            'last_read_at' => $this->last_read_at ? Carbon::parse($this->last_read_at)->toIso8601String() : null,
            // Groups have an owner (who edits it and removes members)
            'owner_id' => $isConversation ? null : (int) $this->creator_id,
            'pinned' => $this->pinned_at !== null,
            'muted' => $this->muted_until !== null && now()->lt($this->muted_until),
            'muted_until' => $this->muted_until !== null && now()->lt($this->muted_until) ? Carbon::parse($this->muted_until)->toIso8601String() : null,
            'last_message' => $latest ? [
                'id' => $latest->id,
                'author_name' => $latest->relationLoaded('author') ? $latest->author?->name : null,
                'text' => $this->previewText($latest),
                'created_at' => $latest->created_at?->toIso8601String(),
            ] : null,
        ];
    }

    private function previewText(Message $latest): string
    {
        $text = Str::limit(trim(html_entity_decode((string) $latest->clean_content, ENT_QUOTES | ENT_HTML5, 'UTF-8')), 80);

        if ($text === '' && ! empty($latest->gif)) {
            return 'GIF';
        }

        // A message with only attachments
        if ($text === '' && (int) ($latest->files_count ?? 0) > 0) {
            return '📎 '.trans_choice('{1} Attachment|[2,*] :count attachments', (int) $latest->files_count);
        }

        return $text;
    }

    private function otherMember(?int $currentUserId): ?User
    {
        if (! $this->relationLoaded('members')) {
            return null;
        }

        return $this->members->firstWhere('id', '!=', $currentUserId) ?? $this->members->first();
    }
}
