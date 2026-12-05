<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class RefreshCache extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:refresh-cache';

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
        $this->call('view:clear');
        
        $this->call('cache:clear');

        $this->info('Cache cleared');

        $this->call('config:cache');

        $this->call('view:cache');

        $this->call('optimize');

        $this->info('Optimized');

        $this->call('route:cache');
    }
}
