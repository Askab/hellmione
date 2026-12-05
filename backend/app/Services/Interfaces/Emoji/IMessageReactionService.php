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

    /** Toggles the user's reaction and broadcasts reaction.toggle; true = added. */
    public function toggleForUser(int $messageId, int $groupId, int $userId, string $emoji) : bool;

    /** The user's most used reaction emoji (most used first). */
    public function getFrequentForUser(int $userId, int $limit = 4) : array;
}
