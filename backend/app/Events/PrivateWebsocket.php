<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;
use InvalidArgumentException;

/**
 * Realtime notification to one user on `private-websocket.user.{id}`.
 *
 * Payload: `{ error: false, data: { type, data } }`. `data` must only contain ids and
 * plain values (no models or collections): events reach every group member, and Pusher
 * drops events over ~10 KB. Clients fetch the full records from the API by id.
 */
class PrivateWebsocket implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        protected int $userId,
        protected string $type,
        protected array $data = []
    ) {
        self::assertPlain($data);
    }

    public function broadcastOn(): Channel
    {
        return new PrivateChannel('websocket.user.'.$this->userId);
    }

    public function broadcastWith(): array
    {
        return [
            'error' => false,
            'data' => [
                'type' => $this->type,
                'data' => $this->data,
            ],
        ];
    }

    public function broadcastAs(): string
    {
        return 'websocket.user.event';
    }

    public function type(): string
    {
        return $this->type;
    }

    public function data(): array
    {
        return $this->data;
    }

    /**
     * Rejects objects (Eloquent models, collections…) anywhere in the payload.
     */
    private static function assertPlain(array $data, string $path = 'data'): void
    {
        foreach ($data as $key => $value) {
            if (is_array($value)) {
                self::assertPlain($value, "{$path}.{$key}");
            } elseif (is_object($value)) {
                throw new InvalidArgumentException(
                    "PrivateWebsocket payload must not contain objects ({$path}.{$key} is ".get_class($value).')'
                );
            }
        }
    }
}
