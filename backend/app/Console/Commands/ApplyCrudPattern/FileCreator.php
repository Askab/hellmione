<?php

namespace App\Console\Commands\ApplyCrudPattern;

use App\Console\Commands\ApplyCrudPattern\Interfaces\IFileCreator;
use Illuminate\Support\Pluralizer;
use Illuminate\Support\Str;

class FileCreator implements IFileCreator
{
    protected string $cwd = '';

    protected array $stubData = [
        // Repository
        'repository_interface.stub' => [
            'name' => 'I{{singular}}Repository',
            'folder' => 'app/Repositories/Interfaces',
        ],
        'repository_class.stub' => [
            'name' => '{{singular}}Repository',
            'folder' => 'app/Repositories',
        ],
        // Service
        'service_interface.stub' => [
            'name' => 'I{{singular}}Service',
            'folder' => 'app/Services/Interfaces',
        ],
        'service_class.stub' => [
            'name' => '{{singular}}Service',
            'folder' => 'app/Services',
        ],
        // Controller
        'controller.stub' => [
            'name' => '{{singular}}Controller',
            'folder' => 'app/Http/Controllers/Api',
        ],
        // Validator
        'validator_interface.stub' => [
            'name' => 'I{{singular}}Validator',
            'folder' => 'app/Validators/Interfaces',
        ],
        'validator_class.stub' => [
            'name' => '{{singular}}Validator',
            'folder' => 'app/Validators',
        ],
        // Service Provider
        'service_provider.stub' => [
            'name' => '{{singular}}ServiceProvider',
            'folder' => 'app/Providers',
        ],
        // Migartion
        'migration.stub' => [
            'name' => '{{today}}_{{PluralSnakeCase}}',
            'folder' => 'database/migrations',
        ],

    ];

    public function __construct()
    {
        $this->cwd = getcwd();
    }

    public function createCrudFiles(string $name, string $namespace): bool
    {
        $singular = $name;
        $namespaceNs = '\\' . str_replace('\\', '', $namespace);
        $plural = Pluralizer::plural($singular);
        $singularLowercase = strtolower($singular[0]) . substr($singular, 1);
        $pluralLowercase = strtolower($plural[0]) . substr($plural, 1);
        $pluralSnakeCase = Str::snake($plural);
        $today = date('Y_m_d_His');

        foreach ($this->stubData as $stub => $stubData) {

            $stubContent = file_get_contents(__DIR__ . '/stubs/' . $stub);
            $finalFileName = str_replace(
                ['{{singular}}', '{{PluralSnakeCase}}', '{{today}}'],
                [$singular, $pluralSnakeCase, $today], 
                $stubData['name']
            );

            if($stub === 'service_provider.stub') {
                $folder = $this->cwd . '/' . $stubData['folder'];
            } else {
                $folder = $this->cwd . '/' . $stubData['folder'] . '/' . str_replace('\\', '', $namespace);
            }
            
            if (! file_exists($folder)) {
                mkdir($folder, 0755, true);
            }

            $finalFilePath = $folder . '/' . $finalFileName . '.php';

            $stubContent = file_get_contents(__DIR__ . '/stubs/' . $stub);

            $stubContent = str_replace('[#Singular#]', $singular, $stubContent);
            $stubContent = str_replace('[#SingularLowercase#]', $singularLowercase, $stubContent);
            $stubContent = str_replace('[#Plural#]', $plural, $stubContent);
            $stubContent = str_replace('[#PluralLowercase#]', $pluralLowercase, $stubContent);
            $stubContent = str_replace('[#PluralSnakeCase#]', $pluralSnakeCase, $stubContent);
            $stubContent = str_replace('[#SubNamespace#]', $namespace, $stubContent);
            $stubContent = str_replace('[#SubNamespaceNs#]', $namespaceNs, $stubContent);

            if (! file_exists($finalFilePath) || $stub == 'service_provider.stub') {

                if( ! file_put_contents($finalFilePath, $stubContent)) {

                    echo 'File could not be created: ' . $finalFilePath . PHP_EOL;
                } else {

                    echo 'File created: ' . $finalFilePath . PHP_EOL;
                }
            } else {

                echo 'File already exists: ' . $finalFilePath . PHP_EOL;
            }
        }

        return true;
    }
}