<?php

namespace Tests\Unit\Controllers\User;

use App\Http\Controllers\User\UserController;
use App\Models\User;
use App\Services\Interfaces\User\IUserService;
use App\Validators\Interfaces\User\IUserValidator;
use Illuminate\Contracts\View\Factory as ViewFactory;
use Illuminate\Contracts\View\View;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Mockery;
use Tests\TestCase;

class UserControllerTest extends TestCase
{
    private IUserService $service;
    private IUserValidator $validator;
    private UserController $controller;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service    = Mockery::mock(IUserService::class);
        $this->validator  = Mockery::mock(IUserValidator::class);
        $this->controller = new UserController($this->service, $this->validator);
    }

    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    private function request(): Request
    {
        return Request::create('/', 'POST');
    }

    // -----------------------------------------------------------------------
    // index
    // -----------------------------------------------------------------------

    public function test_index_returns_view(): void
    {
        $mockView = Mockery::mock(View::class);
        $mockView->shouldReceive('name')->andReturn('pages/index');

        $this->mock(ViewFactory::class)
            ->shouldReceive('make')
            ->with('pages/index', Mockery::any(), Mockery::any())
            ->andReturn($mockView);

        $response = $this->controller->index($this->request());

        $this->assertInstanceOf(View::class, $response);
        $this->assertSame('pages/index', $response->name());
    }

    // -----------------------------------------------------------------------
    // create
    // -----------------------------------------------------------------------

    public function test_create_returns_error_when_validation_fails(): void
    {
        $this->validator->shouldReceive('validateNew')
            ->once()
            ->andReturn(['error' => true, 'data' => ['name' => 'The name field is required.']]);

        $response = $this->controller->create($this->request());

        $this->assertInstanceOf(JsonResponse::class, $response);
        $data = $response->getData(true);
        $this->assertTrue($data['error']);
        $this->assertArrayHasKey('messages', $data);
    }

    public function test_create_returns_success_when_service_creates_user(): void
    {
        $user = new User();
        $user->id = 1;
        $user->setAppends([]);

        $this->validator->shouldReceive('validateNew')
            ->once()
            ->andReturn(['error' => false, 'data' => ['name' => 'John', 'email' => 'john@example.com']]);

        $this->service->shouldReceive('create')
            ->once()
            ->with(['name' => 'John', 'email' => 'john@example.com'])
            ->andReturn($user);

        $response = $this->controller->create($this->request());

        $this->assertInstanceOf(JsonResponse::class, $response);
        $data = $response->getData(true);
        $this->assertFalse($data['error']);
        $this->assertArrayHasKey('message', $data);
    }

    public function test_create_returns_error_when_service_fails(): void
    {
        $this->validator->shouldReceive('validateNew')
            ->once()
            ->andReturn(['error' => false, 'data' => ['name' => 'John', 'email' => 'john@example.com']]);

        $this->service->shouldReceive('create')
            ->once()
            ->andReturn(null);

        $response = $this->controller->create($this->request());

        $data = $response->getData(true);
        $this->assertTrue($data['error']);
        $this->assertArrayHasKey('message', $data);
    }

    // -----------------------------------------------------------------------
    // update
    // -----------------------------------------------------------------------

    public function test_update_returns_error_when_validation_fails(): void
    {
        $this->validator->shouldReceive('validateUpdate')
            ->once()
            ->andReturn(['error' => true, 'data' => ['id' => 'The id field is required.']]);

        $response = $this->controller->update($this->request());

        $data = $response->getData(true);
        $this->assertTrue($data['error']);
        $this->assertArrayHasKey('messages', $data);
    }

    public function test_update_returns_success_when_service_updates_user(): void
    {
        $this->validator->shouldReceive('validateUpdate')
            ->once()
            ->andReturn(['error' => false, 'data' => ['id' => 5, 'name' => 'Updated Name']]);

        // Controller strips 'id' from the data before passing it to the service
        $this->service->shouldReceive('update')
            ->once()
            ->with(5, ['name' => 'Updated Name'])
            ->andReturn(true);

        $response = $this->controller->update($this->request());

        $data = $response->getData(true);
        $this->assertFalse($data['error']);
        $this->assertArrayHasKey('message', $data);
    }

    public function test_update_returns_error_when_service_fails(): void
    {
        $this->validator->shouldReceive('validateUpdate')
            ->once()
            ->andReturn(['error' => false, 'data' => ['id' => 5, 'name' => 'Updated Name']]);

        $this->service->shouldReceive('update')
            ->once()
            ->andReturn(false);

        $response = $this->controller->update($this->request());

        $data = $response->getData(true);
        $this->assertTrue($data['error']);
        $this->assertArrayHasKey('message', $data);
    }

    public function test_update_strips_id_from_data_passed_to_service(): void
    {
        $this->validator->shouldReceive('validateUpdate')
            ->andReturn(['error' => false, 'data' => ['id' => 7, 'email' => 'new@example.com', 'name' => 'Jane']]);

        $this->service->shouldReceive('update')
            ->once()
            ->with(7, Mockery::on(fn($d) => !array_key_exists('id', $d) && $d['name'] === 'Jane'))
            ->andReturn(true);

        $this->controller->update($this->request());
        $this->addToAssertionCount(1);
    }

    // -----------------------------------------------------------------------
    // delete
    // -----------------------------------------------------------------------

    public function test_delete_returns_400_when_validation_fails(): void
    {
        $this->validator->shouldReceive('validateDelete')
            ->once()
            ->andReturn(['error' => true, 'data' => ['id' => 'The id field is required.']]);

        $response = $this->controller->delete($this->request());

        $this->assertSame(400, $response->getStatusCode());
        $data = $response->getData(true);
        $this->assertTrue($data['error']);
        $this->assertArrayHasKey('messages', $data);
    }

    public function test_delete_returns_error_when_user_not_found(): void
    {
        $this->validator->shouldReceive('validateDelete')
            ->once()
            ->andReturn(['error' => false, 'data' => ['id' => 99]]);

        $this->service->shouldReceive('getById')
            ->once()
            ->with(99)
            ->andReturn(null);

        $response = $this->controller->delete($this->request());

        $data = $response->getData(true);
        $this->assertTrue($data['error']);
        $this->assertArrayHasKey('message', $data);
    }

    public function test_delete_returns_success_when_service_deletes_user(): void
    {
        $user = new User();
        $user->id = 3;
        $user->setAppends([]);

        $this->validator->shouldReceive('validateDelete')
            ->once()
            ->andReturn(['error' => false, 'data' => ['id' => 3]]);

        $this->service->shouldReceive('getById')->with(3)->andReturn($user);
        $this->service->shouldReceive('delete')->with(3)->andReturn(true);

        $response = $this->controller->delete($this->request());

        $data = $response->getData(true);
        $this->assertFalse($data['error']);
        $this->assertArrayHasKey('message', $data);
    }

    public function test_delete_returns_error_when_service_delete_fails(): void
    {
        $user = new User();
        $user->id = 4;
        $user->setAppends([]);

        $this->validator->shouldReceive('validateDelete')
            ->once()
            ->andReturn(['error' => false, 'data' => ['id' => 4]]);

        $this->service->shouldReceive('getById')->with(4)->andReturn($user);
        $this->service->shouldReceive('delete')->with(4)->andReturn(false);

        $response = $this->controller->delete($this->request());

        $data = $response->getData(true);
        $this->assertTrue($data['error']);
        $this->assertArrayHasKey('message', $data);
    }

    public function test_delete_does_not_call_delete_service_when_user_not_found(): void
    {
        $this->validator->shouldReceive('validateDelete')
            ->andReturn(['error' => false, 'data' => ['id' => 99]]);

        $this->service->shouldReceive('getById')->with(99)->andReturn(null);
        $this->service->shouldNotReceive('delete');

        $this->controller->delete($this->request());
        $this->addToAssertionCount(1);
    }
}
