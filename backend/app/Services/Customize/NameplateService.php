<?php

namespace App\Services\Customize;

use App\Models\Nameplate;
use App\Repositories\Interfaces\Customize\INameplateRepository;
use App\Services\Interfaces\Customize\INameplateService;
use App\Services\Interfaces\File\IFileService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;

class NameplateService implements INameplateService
{
    public function __construct(
        protected INameplateRepository $repository,
        protected IFileService $fileService,
    ) {}

    public function getAll(): Collection
    {

        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator
    {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id): ?Nameplate
    {

        return $this->repository->getById($id);
    }

    public function getByUserId(int $userId): ?Nameplate
    {

        return $this->repository->getByUserId($userId);
    }

    public function setForUser(int $userId, UploadedFile $image): ?Nameplate
    {

        $file = $this->fileService->upload($image);

        if ($file === null) {
            return null;
        }

        $previousFileId = $this->repository->getByUserId($userId)?->file_id;

        $nameplate = $this->repository->refreshForUser($userId, $file->id);

        if ($previousFileId !== null && $previousFileId !== $file->id) {
            $this->fileService->delete($previousFileId);
        }

        return $nameplate;
    }

    public function removeForUser(int $userId): bool
    {

        $nameplate = $this->repository->getByUserId($userId);

        if ($nameplate === null) {
            return false;
        }

        if (! $this->repository->delete($nameplate->id)) {
            return false;
        }

        $this->fileService->delete($nameplate->file_id);

        return true;
    }

    public function create(array $data): ?Nameplate
    {

        return $this->repository->create($data);
    }

    public function update(int $id, array $data): bool
    {

        return $this->repository->update($id, $data);
    }

    public function delete(int $id): bool
    {

        return $this->repository->delete($id);
    }
}
