<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class WebRTCSignalEvent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $roomId;
    public $from;
    public $to;
    public $type;
    public $signal;

    public function __construct($data)
    {
        // Kézzel rendeljük hozzá, hogy biztosan publikusak legyenek
        $this->roomId = $data['roomId'] ?? 1;
        $this->from   = $data['from']   ?? null;
        $this->to     = $data['to']     ?? 'all';
        $this->type   = $data['type']   ?? 'user-joined';
        $this->signal = $data['signal'] ?? null;
    }

    public function broadcastOn() {
        return new PrivateChannel('room-' . $this->roomId);
    }

    public function broadcastAs() {
        return 'webrtc-signal';
    }
}