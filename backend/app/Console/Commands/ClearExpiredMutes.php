<?php

namespace App\Console\Commands;

use App\Events\PrivateWebsocket;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ClearExpiredMutes extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:clear-expired-mutes';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Command description';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $expiredMutes = DB::table('groups_users_connections')
            ->whereNotNull('muted_until')
            ->where('muted_until', '<=', now())
            ->get(['user_id', 'group_id']);

        if ($expiredMutes->isEmpty()) {
            return;
        }

        DB::table('groups_users_connections')
            ->whereNotNull('muted_until')
            ->where('muted_until', '<=', now())
            ->update(['muted_until' => null]);

        foreach ($expiredMutes as $mute) {

            broadcast(new PrivateWebsocket($mute->user_id, [
                'error' => false,
                'data' => [
                    'groupId' => $mute->group_id,
                    'type' => 'group.unmute',
                ]
            ]))->toOthers();
        }
    }
}
