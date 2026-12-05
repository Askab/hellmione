<?php

// app/Notifications/NewMessageNotification.php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

class NewMessageNotification extends Notification
{
    use Queueable;

    protected $senderName;

    protected $messageText;

    protected int $groupId = 0;

    public function __construct($senderName, $messageText, $groupId)
    {
        $this->senderName = $senderName;
        $this->messageText = $messageText;
        $this->groupId = $groupId;
    }

    // Meghatározzuk, hogy WebPush csatornán küldjük
    public function via($notifiable)
    {
        return [WebPushChannel::class];
    }

    // Itt állítjuk össze az értesítés tartalmát
    public function toWebPush($notifiable, $notification)
    {
        return (new WebPushMessage)
            ->title($this->senderName)
            ->icon('/favicon-32x32.png')
            ->body($this->messageText)
            // Opened by notifications-sw.js when the notification is clicked
            ->data(['url' => rtrim(config('app.frontend_url'), '/').'/groups/'.$this->groupId]);
    }
}
