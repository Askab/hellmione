<?php

namespace App\Repositories\Interfaces\Common;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;

interface ICommonRepository {

    public function getAll() : Collection;
    public function create(array $data) : Model|null;
    public function update(int $id, array $data) : bool;
    public function delete(int $id) : bool;
}