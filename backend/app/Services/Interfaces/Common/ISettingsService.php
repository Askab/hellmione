<?php

namespace App\Services\Interfaces\Common;

use App\Models\Settings;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ISettingsService {

    public function getAll() : Collection;

    public function getById(int $id) : Settings;

    public function getByUserId(int $id) : Settings;

    public function set(string $key, string $value) : bool;

    public function create(array $data) : Settings | null;

    public function update(int $id, array $data) : bool;

    public function delete(int $id) : bool;
}