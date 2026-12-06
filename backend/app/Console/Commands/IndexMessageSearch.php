<?php

namespace App\Console\Commands;

use App\Repositories\Interfaces\Message\IMessageRepository;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class IndexMessageSearch extends Command
{
    protected $signature = 'app:index-message-search {--all : Rebuild every message, not only the ones without search text}';

    protected $description = 'Fill messages.search_text (plain text for message search) for existing messages';

    public function handle(IMessageRepository $messages): int
    {
        $query = DB::table('messages')->select('id')->when(! $this->option('all'), fn ($q) => $q->whereNull('search_text'));
        $total = (clone $query)->count();
        $done = 0;

        $query->orderBy('id')->chunkById(500, function ($rows) use ($messages, &$done) {
            foreach ($rows as $row) {
                $messages->refreshSearchText((int) $row->id);
            }
            $done += $rows->count();
        });

        $this->info("Indexed {$done} of {$total} message(s).");

        return self::SUCCESS;
    }
}
