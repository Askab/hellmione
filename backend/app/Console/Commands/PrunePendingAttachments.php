<?php

namespace App\Console\Commands;

use App\Services\Interfaces\File\IFileService;
use Illuminate\Console\Command;

class PrunePendingAttachments extends Command
{
    protected $signature = 'app:prune-pending-attachments';

    protected $description = 'Delete chat attachments that were uploaded but never sent (file.pending_attachment_ttl_hours)';

    public function handle(IFileService $files): int
    {
        $deleted = $files->prunePendingAttachments();

        $this->info("Deleted {$deleted} unsent attachment(s).");

        return self::SUCCESS;
    }
}
