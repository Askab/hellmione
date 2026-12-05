<?php

namespace Tests\Unit\Repositories\Emoji;

use App\Models\MessageReaction;
use App\Repositories\Emoji\MessageReactionRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MessageReactionRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private MessageReactionRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new MessageReactionRepository();
    }

    private function makeReaction(array $overrides = []): MessageReaction
    {
        return MessageReaction::create(array_merge([
            'message_id' => 1,
            'user_id' => 1,
            'emoji' => '😀',
        ], $overrides));
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_get_all_returns_all_records(): void
    {
        $this->makeReaction(['user_id' => 1]);
        $this->makeReaction(['user_id' => 2]);

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_create_persists_and_returns_entity(): void
    {
        $result = $this->repository->create([
            'message_id' => 1,
            'user_id' => 1,
            'emoji' => '❤️',
        ]);

        $this->assertInstanceOf(MessageReaction::class, $result);
        $this->assertDatabaseHas('message_reactions', ['emoji' => '❤️']);
    }

    public function test_get_by_id_returns_record(): void
    {
        $reaction = $this->makeReaction();

        $result = $this->repository->getById($reaction->id);

        $this->assertInstanceOf(MessageReaction::class, $result);
        $this->assertEquals($reaction->id, $result->id);
    }

    public function test_get_all_paginate_returns_total_count(): void
    {
        $this->makeReaction(['user_id' => 1]);
        $this->makeReaction(['user_id' => 2]);

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10]);

        $this->assertEquals(2, $result->total());
    }

    public function test_update_modifies_existing_record(): void
    {
        $reaction = $this->makeReaction(['emoji' => '😀']);

        $result = $this->repository->update($reaction->id, ['emoji' => '😂']);

        $this->assertTrue($result);
        $this->assertDatabaseHas('message_reactions', ['id' => $reaction->id, 'emoji' => '😂']);
    }

    public function test_update_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->update(999, ['emoji' => '😂']);
    }

    public function test_delete_removes_record(): void
    {
        $reaction = $this->makeReaction();

        $result = $this->repository->delete($reaction->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('message_reactions', ['id' => $reaction->id]);
    }

    public function test_delete_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->delete(999);
    }

    public function test_toggle_creates_reaction_when_it_does_not_exist(): void
    {
        if (config('database.default') === 'sqlite') {
            $this->markTestSkipped('BINARY keyword is MySQL-specific — skipped for SQLite.');
        }

        $data = ['message_id' => 1, 'user_id' => 1, 'emoji' => '😀'];

        $result = $this->repository->toggle($data);

        $this->assertInstanceOf(MessageReaction::class, $result);
        $this->assertDatabaseHas('message_reactions', ['message_id' => 1, 'user_id' => 1]);
    }

    public function test_toggle_deletes_reaction_when_it_already_exists(): void
    {
        if (config('database.default') === 'sqlite') {
            $this->markTestSkipped('BINARY keyword is MySQL-specific — skipped for SQLite.');
        }

        $this->makeReaction(['message_id' => 2, 'user_id' => 3, 'emoji' => '😀']);

        $data = ['message_id' => 2, 'user_id' => 3, 'emoji' => '😀'];

        $result = $this->repository->toggle($data);

        $this->assertInstanceOf(MessageReaction::class, $result);
        $this->assertFalse($result->exists);
        $this->assertDatabaseMissing('message_reactions', ['message_id' => 2, 'user_id' => 3]);
    }
}
