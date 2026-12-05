<?php

namespace Tests\Feature\Controllers\Api\Common;

use App\Http\Controllers\Api\Common\ImageProxyController;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ImageProxyControllerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create(), 'sanctum');
    }

    private function proxy(string $url)
    {
        return $this->get('/api/proxy/image?url='.urlencode($url), ['Accept' => 'application/json']);
    }

    public function test_serves_images_from_allowed_hosts(): void
    {
        Http::fake(['scontent.cdninstagram.com/*' => Http::response('PNGDATA', 200, ['Content-Type' => 'image/png'])]);

        $response = $this->proxy('https://scontent.cdninstagram.com/v/t51/photo.png');

        $response->assertOk();
        $this->assertSame('PNGDATA', $response->getContent());
        $this->assertSame('image/png', $response->headers->get('Content-Type'));
        $this->assertSame('nosniff', $response->headers->get('X-Content-Type-Options'));
    }

    /**
     * @dataProvider rejectedUrls
     */
    public function test_rejects_urls_outside_the_allowlist(string $url): void
    {
        Http::fake();

        $this->proxy($url)->assertStatus(422);

        Http::assertNothingSent();
    }

    public static function rejectedUrls(): array
    {
        return [
            'internal ip' => ['https://169.254.169.254/latest/meta-data'],
            'localhost' => ['https://localhost/admin'],
            'plain http' => ['http://www.instagram.com/p/x/media'],
            'other host' => ['https://evil.example.com/image.png'],
            'look-alike host' => ['https://notinstagram.com/x.png'],
            'suffix trick' => ['https://instagram.com.evil.com/x.png'],
            'credentials' => ['https://user:pass@instagram.com/x.png'],
            'custom port' => ['https://instagram.com:8443/x.png'],
            'file scheme' => ['file:///etc/passwd'],
            'empty' => [''],
        ];
    }

    public function test_does_not_return_non_image_or_svg_content(): void
    {
        Http::fake([
            'www.instagram.com/html*' => Http::response('<html>', 200, ['Content-Type' => 'text/html']),
            'www.instagram.com/svg*' => Http::response('<svg/>', 200, ['Content-Type' => 'image/svg+xml']),
        ]);

        $this->proxy('https://www.instagram.com/html')->assertNotFound();
        $this->proxy('https://www.instagram.com/svg')->assertNotFound();
    }

    public function test_does_not_follow_redirects(): void
    {
        Http::fake(['www.facebook.com/*' => Http::response('', 302, ['Location' => 'https://169.254.169.254/'])]);

        $this->proxy('https://www.facebook.com/photo.jpg')->assertNotFound();
    }

    public function test_allowlist_helper(): void
    {
        $this->assertTrue(ImageProxyController::isAllowed('https://instagram.com/p/x/media'));
        $this->assertTrue(ImageProxyController::isAllowed('https://scontent-vie1-1.xx.fbcdn.net/v/a.jpg'));
        $this->assertFalse(ImageProxyController::isAllowed('https://fbcdn.net.evil.io/a.jpg'));
    }

    public function test_requires_authentication(): void
    {
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/proxy/image?url=x')->assertUnauthorized();
    }
}
