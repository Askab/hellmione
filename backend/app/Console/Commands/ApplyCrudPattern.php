<?php

namespace App\Console\Commands;

use App\Console\Commands\ApplyCrudPattern\Interfaces\IFileCreator;

use Illuminate\Console\Command;

class ApplyCrudPattern extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:apply-crud-pattern  {--name=} {--namespace=?}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Scaffold a domain: model, migration, provider, repository, service, validator (+ interfaces) and an /api controller';

    public function __construct(
        protected IFileCreator $fileCreator
    ){
        parent::__construct();
    }

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $name = $this->option('name');
        $namespace = (ucfirst($this->option('namespace')) ?? 'Common') . '\\';

        $className = ucfirst($name[0]) . substr($name, 1);

        $this->info('Applying CRUD pattern...');

        $cwd = getcwd();

        $this->info('Working dir: ' . $cwd);

        $this->info('Make provider...');

        $this->call('make:provider', ['name' => $className . 'ServiceProvider']);

        $this->info('Creating model...');

        $this->call('make:model', ['name' => $className]);

        $this->info('Creating CRUD files...');

        if(! $this->fileCreator->createCrudFiles($className , $namespace)) {
            $this->error('Error creating CRUD files.');
            return 1;
        }

        $this->info('Done.');
    }
}
