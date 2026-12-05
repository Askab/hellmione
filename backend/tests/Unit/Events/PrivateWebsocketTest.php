<?php

namespace Tests\Unit\Events;

use App\Events\PrivateWebsocket;
use App\Models\User;
use InvalidArgumentException;
use Tests\TestCase;

class PrivateWebsocketTest extends TestCase
{
    public function test_broadcasts_type_and_data_to_the_users_private_channel(): void
    {
        $event = new PrivateWebsocket(7, 'message.new', ['id' => 1, 'group_id' => 2]);

        $this->assertSame('private-websocket.user.7', $event->broadcastOn()->name);
        $this->assertSame('websocket.user.event', $event->broadcastAs());
        $this->assertSame(
            ['error' => false, 'data' => ['type' => 'message.new', 'data' => ['id' => 1, 'group_id' => 2]]],
            $event->broadcastWith()
        );
    }

    public function test_rejects_models_in_the_payload(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('data.user');

        new PrivateWebsocket(1, 'user.updated', ['user' => new User]);
    }

    public function test_rejects_objects_nested_in_arrays(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('data.meta.list');

        new PrivateWebsocket(1, 'x', ['meta' => ['list' => collect([1])]]);
    }

    public function test_allows_plain_nested_values(): void
    {
        $event = new PrivateWebsocket(1, 'reaction.toggle', ['emoji' => '😀', 'ids' => [1, 2], 'ok' => true, 'none' => null]);

        $this->assertSame('reaction.toggle', $event->type());
    }
}
