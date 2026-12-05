<?php

namespace Tests\Unit\Repositories\Emoji;

use App\Models\CustomEmoji;
use App\Repositories\Emoji\CustomEmojiRepository;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomEmojiRepositoryTest extends TestCase
{
    use RefreshDatabase;

    private CustomEmojiRepository $repository;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repository = new CustomEmojiRepository();
    }

    private function makeEmoji(array $overrides = []): CustomEmoji
    {
        return CustomEmoji::create(array_merge([
            'name' => 'happy',
            'file_id' => 1,
        ], $overrides));
    }

    public function test_get_all_returns_empty_collection_initially(): void
    {
        $this->assertCount(0, $this->repository->getAll());
    }

    public function test_get_all_returns_all_records(): void
    {
        $this->makeEmoji(['name' => 'happy']);
        $this->makeEmoji(['name' => 'sad']);

        $this->assertCount(2, $this->repository->getAll());
    }

    public function test_create_persists_and_returns_entity(): void
    {
        $result = $this->repository->create(['name' => 'laugh', 'file_id' => 2]);

        $this->assertInstanceOf(CustomEmoji::class, $result);
        $this->assertDatabaseHas('custom_emojis', ['name' => 'laugh']);
    }

    public function test_get_by_id_returns_record(): void
    {
        $emoji = $this->makeEmoji(['name' => 'wink']);

        $result = $this->repository->getById($emoji->id);

        $this->assertInstanceOf(CustomEmoji::class, $result);
        $this->assertEquals($emoji->id, $result->id);
    }

    public function test_get_all_paginate_returns_total_count(): void
    {
        $this->makeEmoji(['name' => 'a']);
        $this->makeEmoji(['name' => 'b']);

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10]);

        $this->assertEquals(2, $result->total());
    }

    public function test_get_all_paginate_filters_by_name_query(): void
    {
        $this->makeEmoji(['name' => 'happy_face']);
        $this->makeEmoji(['name' => 'sad_face']);

        $result = $this->repository->getAllPaginate(['itemsPerPage' => 10], ['query' => 'happy']);

        $this->assertEquals(1, $result->total());
    }

    public function test_update_modifies_existing_record(): void
    {
        $emoji = $this->makeEmoji(['name' => 'old_name']);

        $result = $this->repository->update($emoji->id, ['name' => 'new_name']);

        $this->assertTrue($result);
        $this->assertDatabaseHas('custom_emojis', ['id' => $emoji->id, 'name' => 'new_name']);
    }

    public function test_update_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->update(999, ['name' => 'new_name']);
    }

    public function test_delete_removes_record(): void
    {
        $emoji = $this->makeEmoji();

        $result = $this->repository->delete($emoji->id);

        $this->assertTrue($result);
        $this->assertDatabaseMissing('custom_emojis', ['id' => $emoji->id]);
    }

    public function test_delete_throws_when_not_found(): void
    {
        $this->expectException(\TypeError::class);
        $this->repository->delete(999);
    }
}
