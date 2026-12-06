<?php

namespace Tests\Feature\Console;

use App\Models\Group;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class IndexMessageSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_fills_the_search_text_of_old_messages_without_marking_them_edited(): void
    {
        $user = User::factory()->create();
        $group = Group::create(['creator_id' => $user->id, 'type' => 2, 'name' => 'G']);
        $old = Message::create(['group_id' => $group->id, 'user_id' => $user->id, 'type' => 1, 'message' => '<p><b>Régi</b> üzenet</p>', 'created_at' => '2026-01-01 10:00:00', 'updated_at' => '2026-01-01 10:00:00']);
        $done = Message::create(['group_id' => $group->id, 'user_id' => $user->id, 'type' => 1, 'message' => '<p>x</p>']);
        DB::table('messages')->where('id', $done->id)->update(['search_text' => 'kept']);

        $this->artisan('app:index-message-search')->expectsOutput('Indexed 1 of 1 message(s).')->assertSuccessful();

        $this->assertSame('Régi üzenet', DB::table('messages')->where('id', $old->id)->value('search_text'));
        $this->assertSame('kept', DB::table('messages')->where('id', $done->id)->value('search_text'));
        $this->assertSame('2026-01-01 10:00:00', DB::table('messages')->where('id', $old->id)->value('updated_at'));

        $this->artisan('app:index-message-search --all')->expectsOutput('Indexed 2 of 2 message(s).');
        $this->assertSame('x', DB::table('messages')->where('id', $done->id)->value('search_text'));
    }
}
