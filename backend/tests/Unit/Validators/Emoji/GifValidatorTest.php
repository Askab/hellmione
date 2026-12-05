<?php

namespace Tests\Unit\Validators\Emoji;

use App\Validators\Emoji\GifValidator;
use App\Validators\Helpers\ValidatorHelper;
use Illuminate\Http\Request;
use Tests\TestCase;

class GifValidatorTest extends TestCase
{
    private GifValidator $validator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->validator = new GifValidator(new ValidatorHelper());
    }

    public function test_validate_get_returns_empty_array(): void
    {
        $this->assertSame([], $this->validator->validateGet(new Request()));
    }

    // validateSearch — query is REQUIRED (not nullable)

    public function test_validate_search_passes_with_query(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => 'cats']));

        $this->assertFalse($result['error']);
    }

    public function test_validate_search_fails_without_query(): void
    {
        $result = $this->validator->validateSearch(new Request([]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_search_fails_when_query_exceeds_100_characters(): void
    {
        $result = $this->validator->validateSearch(new Request(['query' => str_repeat('g', 101)]));

        $this->assertTrue($result['error']);
    }

    // validateFavorite

    public function test_validate_favorite_passes_with_all_required_fields(): void
    {
        $result = $this->validator->validateFavorite(new Request([
            'external_id' => 42,
            'url'         => 'https://media.giphy.com/abc.gif',
            'tiny_url'    => 'https://media.giphy.com/tiny.gif',
            'title'       => 'Funny Cat',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_favorite_passes_with_optional_slug(): void
    {
        $result = $this->validator->validateFavorite(new Request([
            'external_id' => 1,
            'url'         => 'https://example.com/gif.gif',
            'tiny_url'    => 'https://example.com/tiny.gif',
            'title'       => 'Test',
            'slug'        => 'funny-cat',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_favorite_passes_without_optional_slug(): void
    {
        $result = $this->validator->validateFavorite(new Request([
            'external_id' => 5,
            'url'         => 'https://example.com/gif.gif',
            'tiny_url'    => 'https://example.com/tiny.gif',
            'title'       => 'Laugh',
        ]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_favorite_fails_without_external_id(): void
    {
        $result = $this->validator->validateFavorite(new Request([
            'url'      => 'https://example.com/gif.gif',
            'tiny_url' => 'https://example.com/tiny.gif',
            'title'    => 'Test',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_favorite_fails_when_external_id_is_zero(): void
    {
        $result = $this->validator->validateFavorite(new Request([
            'external_id' => 0,
            'url'         => 'https://example.com/gif.gif',
            'tiny_url'    => 'https://example.com/tiny.gif',
            'title'       => 'Test',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_favorite_fails_without_url(): void
    {
        $result = $this->validator->validateFavorite(new Request([
            'external_id' => 1,
            'tiny_url'    => 'https://example.com/tiny.gif',
            'title'       => 'Test',
        ]));

        $this->assertTrue($result['error']);
    }

    public function test_validate_favorite_fails_without_title(): void
    {
        $result = $this->validator->validateFavorite(new Request([
            'external_id' => 1,
            'url'         => 'https://example.com/gif.gif',
            'tiny_url'    => 'https://example.com/tiny.gif',
        ]));

        $this->assertTrue($result['error']);
    }

    // validateNew / validateUpdate / validateDelete (boilerplate rules)

    public function test_validate_delete_passes_with_valid_id(): void
    {
        $result = $this->validator->validateDelete(new Request(['id' => 1]));

        $this->assertFalse($result['error']);
    }

    public function test_validate_delete_fails_without_id(): void
    {
        $result = $this->validator->validateDelete(new Request([]));

        $this->assertTrue($result['error']);
    }
}
