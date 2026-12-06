<?php

namespace App\Services\File;

use App\Models\File;
use App\Repositories\Interfaces\File\IFileRepository;
use App\Services\Interfaces\Common\IConfigService;
use App\Services\Interfaces\File\IFileService;
use App\Services\Interfaces\User\IUserService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File as FileFacade;

class FileService implements IFileService
{
    public function __construct(
        protected IFileRepository $repository,
        protected IConfigService $configService,
        protected IUserService $userService
    ) {}

    public function getAll(): Collection
    {

        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []): LengthAwarePaginator
    {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id): ?File
    {

        return $this->repository->getById($id);
    }

    public function create(array $data): ?File
    {

        $model = $this->repository->create($data);

        if ($model !== null) {
            return $model;
        }

        return null;
    }

    public function store(UploadedFile $file, string $customPath = ''): array
    {

        $extension = $file->getClientOriginalExtension();
        $filename = substr(
            $file->getClientOriginalName(),
            0,
            strrpos($file->getClientOriginalName(), '.')
        )
             .'_'.time().'.'.$extension;

        $filename = str_replace([' ', '#'], ['_', '_'], $filename);

        $path = $this->getFullFilePathForWriting($filename).($customPath == '' ? '' : '/'.$customPath);
        $size = $file->getSize();

        /**
         * I tried Storage::putFile(), but it doesn't move the file.
         * Maybe I made mistakes,but now I stick with the old school method
         */
        if (move_uploaded_file($file->path(), $path)) {

            return [
                'error' => false,
                'data' => [
                    'filename' => $filename,
                    'extension' => $extension,
                    'size' => $size / 1024, // in KB
                ],
            ];

        } else {

            return [
                'error' => true,
                'data' => [
                    'message' => 'File ('.$filename.') upload error!',
                ],
            ];
        }
    }

    public function upload(UploadedFile $file, array $attributes = []): ?File
    {

        $stored = $this->store($file);

        if ($stored['error']) {

            return null;
        }

        try {
            $file = $this->create([
                'uploader_id' => $this->userService->getCurrentUser()->id,
                'name' => $stored['data']['filename'],
                'ext' => $stored['data']['extension'],
                'size' => $stored['data']['size'],
                'created_at' => now(),
                'updated_at' => now(),
            ] + $attributes);
        } catch (\Throwable $exception) {
            $file = null;
            $failure = $exception;
        }

        // No record, no file: don't leave an orphan on the disk
        if ($file === null) {
            $path = $this->getFullFilePathForWriting($stored['data']['filename']);
            if (FileFacade::exists($path)) {
                FileFacade::delete($path);
            }
        }

        if (isset($failure)) {
            throw $failure;
        }

        return $file;
    }

    public function update(int $id, array $data): bool
    {

        if ($this->repository->update($id, $data)) {

            return true;
        }

        return false;
    }

    public function delete(int $id): bool
    {

        $file = $this->getById($id);

        if ($file === null) {

            return false;
        }

        $path = $this->getFullFilePathForReading($file);

        if (FileFacade::exists($path)) {

            if (unlink($path) === false) {

                return false;
            }
        }

        if ($this->repository->delete($id)) {

            return true;
        }

        return false;
    }

    public function getFullFilePathForWriting(string $filename): string
    {

        $fileConfig = $this->configService->getConfigValue('file');
        $userId = $this->userService->getCurrentUser()->id;

        $userUploadPath = (substr($filename, 0, 6) == 'system')
            ? $fileConfig['storage_upload_path']
            : str_replace('{id}', $userId, $fileConfig['storage_user_upload_path']);

        $userUploadPath = storage_path($userUploadPath);

        if (! FileFacade::exists($userUploadPath)) {
            FileFacade::makeDirectory(path: $userUploadPath, recursive: true);
        }

        return $userUploadPath.'/'.$filename;
    }

    public function getFullFilePathForReading(File $fileModel): string
    {

        $fileConfig = $this->configService->getConfigValue('file');
        $userId = $fileModel->uploader_id;

        $userUploadPath = (substr($fileModel->name, 0, 6) == 'system')
            ? $fileConfig['storage_upload_path']
            : str_replace('{id}', $userId, $fileConfig['storage_user_upload_path']);

        $userUploadPath = storage_path($userUploadPath);

        return $userUploadPath.'/'.$fileModel->name;
    }

    public function canView(File $file, int $userId): bool
    {
        if ($this->repository->isAttachedToMessage($file->id)) {
            return $this->repository->isVisibleThroughMessages($file->id, $userId);
        }

        if ($file->is_attachment) {
            return (int) $file->uploader_id === $userId;
        }

        return true;
    }

    public function prunePendingAttachments(): int
    {
        $before = now()->subHours((int) $this->configService->getConfigValue('file.pending_attachment_ttl_hours'));
        $deleted = 0;

        foreach ($this->repository->getPendingAttachmentIds($before) as $id) {
            if ($this->delete($id)) {
                $deleted++;
            }
        }

        return $deleted;
    }
}
