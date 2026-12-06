<?php

namespace App\Repositories\Interfaces\File;

use App\Models\File;
use App\Repositories\Interfaces\Common\ICommonRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface IFileRepository extends ICommonRepository
{
    /**
     * Returns the data in a paginated form
     *
     * @return LengthAwarePaginator $searchData
     */
    public function getAllPaginate(array $parameters, array $searchData): LengthAwarePaginator;

    /**
     * Return with a File model
     */
    public function getById(int $id): ?File;

    /**
     * Creates a new File record
     */
    public function create(array $data): ?File;

    /**
     * Updates a File record
     *
     * @return File
     */
    public function update(int $id, array $data): bool;

    /**
     * Deletes a File record by id
     */
    public function delete(int $id): bool;

    /**
     * Whether the file is attached to any message.
     */
    public function isAttachedToMessage(int $fileId): bool;

    /**
     * Whether the user is a member of a group with a message the file is attached to.
     */
    public function isVisibleThroughMessages(int $fileId, int $userId): bool;

    /**
     * Ids of attachments uploaded before `$before` and never sent in a message.
     */
    public function getPendingAttachmentIds(\DateTimeInterface $before): array;
}
