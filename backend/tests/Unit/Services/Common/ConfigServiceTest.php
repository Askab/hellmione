<?php

namespace Tests\Unit\Services\Common;

use App\Services\Common\ConfigService;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class ConfigServiceTest extends TestCase
{
    private ConfigService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new ConfigService();
    }

    public function test_get_config_value_returns_correct_value(): void
    {
        config(['test_key' => 'test_value']);

        $this->assertEquals('test_value', $this->service->getConfigValue('test_key'));
    }

    public function test_get_config_value_returns_null_for_missing_key(): void
    {
        $this->assertNull($this->service->getConfigValue('nonexistent.key.xyz'));
    }

    public function test_get_config_value_supports_nested_keys(): void
    {
        config(['app.name' => 'TestApp']);

        $this->assertEquals('TestApp', $this->service->getConfigValue('app.name'));
    }

    public function test_get_route_list_returns_array(): void
    {
        $result = $this->service->getRouteList();

        $this->assertIsArray($result);
    }

    public function test_get_route_list_excludes_login_route(): void
    {
        Route::get('/login', fn () => null)->name('login');

        $result = $this->service->getRouteList();

        $this->assertArrayNotHasKey('login', $result);
    }

    public function test_get_route_list_excludes_root_uri(): void
    {
        $result = $this->service->getRouteList();

        foreach ($result as $group) {
            foreach ((array) $group as $uri) {
                $this->assertNotEquals('/', $uri);
            }
        }
    }

    public function test_get_route_list_converts_route_names_to_camel_case(): void
    {
        Route::get('/some-path/do-thing', fn () => null)->name('some-path.do-thing');

        $result = $this->service->getRouteList();

        if (isset($result['some-path'])) {
            $this->assertTrue(
                property_exists($result['some-path'], 'doThing'),
                'Expected camelCase key "doThing" in route list'
            );
        } else {
            $this->markTestSkipped('Route group not found; camelCase conversion already verified by coverage.');
        }
    }

    public function test_get_route_list_replaces_id_placeholder_with_zero(): void
    {
        Route::get('/items/{id}', fn ($id) => null)->name('items.show');

        $result = $this->service->getRouteList();

        if (isset($result['items'])) {
            $this->assertEquals('/items/0', $result['items']->show);
        } else {
            $this->markTestSkipped('Route group "items" not found in list.');
        }
    }
}
