<?php

namespace Tests\Feature\Console;

use App\Models\File;
use App\Models\Group;
use App\Models\Message;
use App\Models\MessagesFilesConnection;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PrunePendingAttachmentsTest extends TestCase
{
    use RefreshDatabase;

    public function test_deletes_only_old_unsent_attachments(): void
    {
        // Nothing exists on disk; the records are what matter here
        config(['file.storage_user_upload_path' => 'framework/testing/prune/users/{id}']);
        $user = User::factory()->create();
        $make = fn (bool $attachment, int $hoursAgo) => File::forceCreate([
            'uploader_id' => $user->id, 'name' => 'f.png', 'ext' => 'png', 'size' => 1,
            'is_attachment' => $attachment, 'created_at' => now()->subHours($hoursAgo), 'updated_at' => now(),
        ]);
        $oldUnsent = $make(true, 30);
        $newUnsent = $make(true, 2);
        $avatar = $make(false, 30);
        $sent = $make(true, 30);
        $group = Group::create(['creator_id' => $user->id, 'type' => 2, 'name' => 'G']);
        $message = Message::create(['group_id' => $group->id, 'user_id' => $user->id, 'type' => 1, 'message' => '']);
        MessagesFilesConnection::create(['message_id' => $message->id, 'file_id' => $sent->id]);

        $this->artisan('app:prune-pending-attachments')->expectsOutput('Deleted 1 unsent attachment(s).')->assertSuccessful();

        $this->assertDatabaseMissing('files', ['id' => $oldUnsent->id]);
        foreach ([$newUnsent, $avatar, $sent] as $kept) {
            $this->assertDatabaseHas('files', ['id' => $kept->id]);
        }
    }
}
