<?php

namespace App\Repositories\Customize;

use App\Models\Nameplate;
use App\Repositories\Interfaces\Customize\INameplateRepository;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class NameplateRepository implements INameplateRepository
{
    protected function getBuilder(array $searchData = []): Builder
    {

        $builder = Nameplate::select();

        if (! empty($searchData) && isset($searchData['user_id'])) {
            $builder->where('user_id', $searchData['user_id']);
        }

        return $builder;
    }

    public function getAll(): Collection
    {

        return Nameplate::all();
    }

    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator
    {

        return $this->getBuilder($searchData)->paginate($parameters['itemsPerPage']);
    }

    public function getById(int $id): ?Nameplate
    {

        return Nameplate::find($id);
    }

    public function getByUserId(int $userId): ?Nameplate
    {

        return Nameplate::where('user_id', $userId)->first();
    }

    public function create(array $data): ?Nameplate
    {

        return Nameplate::create($data) ?: null;
    }

    public function update(int $id, array $data): bool
    {

        $entity = $this->getById($id);

        if ($entity === null) {
            return false;
        }

        return $entity->fill($data)->save();
    }

    public function refreshForUser(int $userId, int $fileId): Nameplate
    {

        return Nameplate::updateOrCreate(
            ['user_id' => $userId],
            ['file_id' => $fileId]
        );
    }

    public function delete(int $id): bool
    {

        $entity = $this->getById($id);

        return $entity !== null && $entity->delete();
    }
}
