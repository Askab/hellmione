<?php

namespace App\Services\Interfaces\Emoji;

use App\Models\MessageReaction;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IMessageReactionService {

    public function getAll() : Collection;

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator;

    public function getById(int $id) : MessageReaction;

    public function create(array $data) : MessageReaction | null;

    public function update(int $id, array $data) : bool;

    public function delete(int $id) : bool;

    public function toggle(array $data) : MessageReaction;

    public function sendReaction(array $data) : void;
}