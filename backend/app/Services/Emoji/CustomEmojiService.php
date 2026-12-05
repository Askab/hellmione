<?php

namespace App\Services\Emoji;

use App\Services\Interfaces\Emoji\ICustomEmojiService;

use App\Models\CustomEmoji;
use App\Repositories\Interfaces\Emoji\ICustomEmojiRepository;

use App\Services\Interfaces\File\IFileService;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class CustomEmojiService implements ICustomEmojiService {

    public function __construct(
        protected ICustomEmojiRepository $repository,
        protected IFileService $fileService,
    ) {}

    public function getAll() : Collection {

        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id) : CustomEmoji|null {
        
        return $this->repository->getById($id);
    }

    public function create(array $data) : CustomEmoji|null {

        $model = $this->repository->create($data);

        if($model !== null){
            return $model;
        }

        return null;
    }

    public function update(int $id, array $data) : bool {
        
        if($this->repository->update($id, $data)){

            return true;
        }

        return false;
    }

    public function delete(int $id) : bool {
        
        if($this->repository->delete($id)){

            return true;
        }

        return false;
    }

    public function createFromUpload(string $name, UploadedFile $image) : CustomEmoji|null {

        $file = $this->fileService->upload($image);

        if($file === null){
            return null;
        }

        return $this->repository->create([
            'name'    => $name,
            'file_id' => $file->id,
        ]);
    }

    public function replaceImage(int $id, UploadedFile $image) : bool {

        $emoji = $this->repository->getById($id);

        if($emoji === null){
            return false;
        }

        $file = $this->fileService->upload($image);

        if($file === null){
            return false;
        }

        return $this->repository->update($id, [
            'name'    => $emoji->name,
            'file_id' => $file->id,
        ]);
    }
}
