<?php

namespace App\Console\Commands;

use App\Services\Interfaces\User\IPresenceService;
use Illuminate\Console\Command;

class PrunePresence extends Command
{
    protected $signature = 'app:prune-presence';

    protected $description = 'Show users offline whose tabs stopped sending heartbeats (closed browser, lost network)';

    public function handle(IPresenceService $presence): int
    {
        $this->info('Offline: '.$presence->pruneStale());

        return self::SUCCESS;
    }
}
