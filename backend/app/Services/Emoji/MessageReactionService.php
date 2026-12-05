<?php

namespace App\Services\Emoji;

use App\Events\PrivateWebsocket;
use App\Services\Interfaces\Emoji\IMessageReactionService;

use App\Models\MessageReaction;
use App\Repositories\Interfaces\Emoji\IMessageReactionRepository;
use App\Services\Interfaces\Message\IGroupService;
use App\Services\Interfaces\User\IUserService;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class MessageReactionService implements IMessageReactionService {

    public function __construct(
        protected IMessageReactionRepository $repository,
        protected IUserService $userService,
        protected IGroupService $groupService
    ) {}

    public function getAll() : Collection {

        return $this->repository->getAll();
    }

    public function getAllPaginate(array $parameters, array $searchData = []) : LengthAwarePaginator {

        return $this->repository->getAllPaginate($parameters, $searchData);
    }

    public function getById(int $id) : MessageReaction {
        
        return $this->repository->getById($id);
    }

    public function create(array $data) : MessageReaction|null {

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

    public function toggle(array $data) : MessageReaction {

        return $this->repository->toggle($data);
    }

    public function sendReaction(array $data) : void {

        $currentUser = $this->userService->getCurrentUser();

         //Get Group member ids
        $groupMemberIds = $this->groupService->getGroupMemberIds($data['group_id']);
        
        foreach($groupMemberIds as $memberId){

            event(new PrivateWebsocket($memberId, [
                'error' => false,
                'data' => [
                    'type' => 'reaction.toggle',
                    'data' => $data
                ]
            ]));
        }
    }
}