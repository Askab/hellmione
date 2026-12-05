<?php

namespace App\Console\Commands\ApplyCrudPattern\Interfaces;

interface IFileCreator
{
    public function createCrudFiles(string $name, string $namespace) : bool;
}
