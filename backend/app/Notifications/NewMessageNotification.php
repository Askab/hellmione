<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

/**
 * Web push about a new message (shown by frontend/public/notifications-sw.js).
 * Queued: sending to the push services must not slow down sending the message.
 * One notification per conversation (`tag`): a newer one replaces the older.
 */
class NewMessageNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly string $title,
        public readonly string $body,
        public readonly int $groupId,
        public readonly bool $mention = false,
    ) {}

    public function via($notifiable): array
    {
        return [WebPushChannel::class];
    }

    public function toWebPush($notifiable, $notification): WebPushMessage
    {
        return (new WebPushMessage)
            ->title($this->title)
            ->icon('/favicon-32x32.png')
            ->badge('/favicon-32x32.png')
            ->body($this->body)
            ->tag('group-'.$this->groupId)
            ->renotify()
            // Opened by notifications-sw.js when the notification is clicked
            ->data([
                'url' => rtrim((string) config('app.frontend_url'), '/').'/groups/'.$this->groupId,
                'mention' => $this->mention,
            ]);
    }
}
