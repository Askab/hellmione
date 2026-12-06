<?php

namespace App\Repositories\File;

use App\Models\File;
use App\Models\MessagesFilesConnection;
use App\Repositories\Interfaces\File\IFileRepository;
use Illuminate\Contracts\Database\Eloquent\Builder;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

class FileRepository implements IFileRepository
{
    public function __construct(

    ) {}

    /**
     * Returns a File query builder with category and cover image.
     */
    protected function getBuilder(array $searchData = []): Builder
    {

        $builder = File::select();

        if (! empty($searchData) && isset($searchData['query'])) {

            $builder->where('name', 'LIKE', "%{$searchData['query']}%");
        }

        return $builder;
    }

    /**
     * Get all Files
     */
    public function getAll(): Collection
    {

        return File::all();
    }

    /**
     * Get all Files models in a paginated form
     *
     * @return LengthAwarePaginator $searchData
     */
    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator
    {

        $builder = $this->getBuilder($searchData);

        return $builder->paginate($parameters['itemsPerPage']);
    }

    /**
     * Get a File record by id
     */
    public function getById(int $id): ?File
    {

        return File::find($id);
    }

    /**
     * Creates a File record
     */
    public function create(array $data): ?File
    {

        $entity = File::create($data);

        if ($entity) {

            return $entity;
        }

        return null;
    }

    /**
     * Updates a File record
     */
    public function update(int $id, array $data): bool
    {

        $entity = $this->getById($id);

        if ($entity) {

            $entity->fill($data);

            if ($entity->save()) {

                return true;
            } else {
                return false;
            }
        }

        return false;
    }

    /**
     * Deletes a File record by id
     */
    public function delete(int $id): bool
    {

        $entity = $this->getById($id);

        if (! $entity) {
            return false;
        }

        return $entity && $entity->delete();
    }

    public function isAttachedToMessage(int $fileId): bool
    {
        return MessagesFilesConnection::where('file_id', $fileId)->exists();
    }

    public function isVisibleThroughMessages(int $fileId, int $userId): bool
    {
        return MessagesFilesConnection::query()
            ->join('messages', 'messages.id', '=', 'messages_files_connections.message_id')
            ->join('groups_users_connections', 'groups_users_connections.group_id', '=', 'messages.group_id')
            ->where('messages_files_connections.file_id', $fileId)
            ->where('groups_users_connections.user_id', $userId)
            ->exists();
    }

    public function getPendingAttachmentIds(\DateTimeInterface $before): array
    {
        return File::query()
            ->where('is_attachment', true)
            ->where('created_at', '<', $before)
            ->whereNotExists(function ($query) {
                $query->selectRaw('1')
                    ->from('messages_files_connections')
                    ->whereColumn('messages_files_connections.file_id', 'files.id');
            })
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }
}
