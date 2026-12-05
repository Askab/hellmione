<?php

namespace Tests\Unit\Jobs;

use App\Events\PrivateWebsocket;
use App\Jobs\LinkCrawlerJob;
use App\Models\Group;
use App\Models\Message;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Mockery;
use Tests\TestCase;

class LinkCrawlerJobTest extends TestCase
{
    protected function tearDown(): void
    {
        Mockery::close();
        parent::tearDown();
    }

    /**
     * Build a Message partial mock with pre-loaded author and group relations.
     * refresh() is stubbed as a no-op; each test must set up its own update() expectation.
     */
    private function makeMessage(int $authorId = 1, array $memberIds = [2]): Message
    {
        $author = new User();
        $author->id = $authorId;
        $author->setAppends([]);

        $members = new EloquentCollection(
            array_map(function (int $id) {
                $u = new User();
                $u->id = $id;
                $u->setAppends([]);
                return $u;
            }, $memberIds)
        );

        $group = new Group();
        $group->setRelation('members', $members);
        $group->setAppends([]);

        $message = Mockery::mock(Message::class)->makePartial();
        $message->shouldReceive('refresh')->zeroOrMoreTimes()->andReturnNull();
        $message->metadata = null;
        $message->setRelation('author', $author);
        $message->setRelation('group', $group);
        $message->setAppends([]);

        return $message;
    }

    // -----------------------------------------------------------------------
    // Image URL path
    // -----------------------------------------------------------------------

    public function test_handle_treats_image_url_as_image_type_and_broadcasts_to_author(): void
    {
        Event::fake();

        $message = $this->makeMessage(authorId: 5);
        $message->shouldReceive('update')
            ->once()
            ->with(Mockery::on(fn($a) => str_contains($a['metadata'], '"type":"image"')))
            ->andReturn(true);

        (new LinkCrawlerJob('https://example.com/photo.jpg', $message))->handle();

        Event::assertDispatched(
            PrivateWebsocket::class,
            fn(PrivateWebsocket $e) => str_contains($e->broadcastOn()->name, 'websocket.user.5')
        );
    }

    public function test_handle_detects_all_supported_image_extensions(): void
    {
        Event::fake();

        foreach (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp'] as $ext) {
            $message = $this->makeMessage();
            $message->shouldReceive('update')->once()->andReturn(true);
            (new LinkCrawlerJob("https://example.com/file.{$ext}", $message))->handle();
        }

        // One PrivateWebsocket event per image URL
        Event::assertDispatched(PrivateWebsocket::class, 7);
    }

    // -----------------------------------------------------------------------
    // Regular link — early exit paths
    // -----------------------------------------------------------------------

    public function test_handle_returns_early_when_http_body_is_empty(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response('', 200)]);

        $message = $this->makeMessage();
        $message->shouldReceive('update')->never();

        (new LinkCrawlerJob('https://example.com/empty', $message))->handle();

        Event::assertNotDispatched(PrivateWebsocket::class);
    }

    public function test_handle_does_not_save_or_broadcast_when_title_is_empty(): void
    {
        Event::fake();
        // An absent title falls back to 'Link'; an empty <title></title> yields '' which is falsy
        Http::fake(['*' => Http::response('<html><head><title></title></head></html>', 200)]);

        $message = $this->makeMessage();
        $message->shouldReceive('update')->never();

        (new LinkCrawlerJob('https://example.com/emptytitle', $message))->handle();

        Event::assertNotDispatched(PrivateWebsocket::class);
    }

    // -----------------------------------------------------------------------
    // Regular link — metadata extraction
    // -----------------------------------------------------------------------

    public function test_handle_saves_title_type_and_url_in_metadata(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response(
            '<html><head><title>Hello World</title></head></html>', 200
        )]);

        $message = $this->makeMessage(authorId: 1, memberIds: [10, 20]);
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://example.com/article', $message))->handle();

        $this->assertSame('Hello World', $captured['title']);
        $this->assertSame('link', $captured['type']);
        $this->assertSame('https://example.com/article', $captured['url']);
        $this->assertNull($captured['embed_html']);
        // Broadcasts once for each group member
        Event::assertDispatched(PrivateWebsocket::class, 2);
    }

    public function test_handle_extracts_og_description_and_og_image(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response(
            '<html><head>
                <title>OG Page</title>
                <meta property="og:description" content="A great page" />
                <meta property="og:image" content="https://example.com/og.jpg" />
            </head></html>',
            200
        )]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://example.com/og', $message))->handle();

        $this->assertSame('A great page', $captured['description']);
        $this->assertSame('https://example.com/og.jpg', $captured['image']);
    }

    public function test_handle_extracts_provider_name_from_host(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response('<html><head><title>Post</title></head></html>', 200)]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://www.github.com/user/repo', $message))->handle();

        $this->assertSame('github', $captured['provider']);
    }

    // -----------------------------------------------------------------------
    // Favicon normalization
    // -----------------------------------------------------------------------

    public function test_handle_keeps_absolute_favicon_url_unchanged(): void
    {
        Event::fake();
        Http::fake([
            'https://example.com/page' => Http::response(
                '<html><head><title>T</title>
                <link rel="icon" href="https://cdn.example.com/favicon.png">
                </head></html>',
                200
            ),
            '*' => Http::response('', 500), // getDominantColor HTTP call fails → default color
        ]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://example.com/page', $message))->handle();

        $this->assertSame('https://cdn.example.com/favicon.png', $captured['favicon']);
    }

    public function test_handle_prepends_scheme_and_host_to_root_relative_favicon(): void
    {
        Event::fake();
        Http::fake([
            'https://example.com/page' => Http::response(
                '<html><head><title>T</title>
                <link rel="icon" href="/assets/favicon.ico">
                </head></html>',
                200
            ),
            // .ico → getDominantColor returns default early without HTTP call
        ]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://example.com/page', $message))->handle();

        $this->assertSame('https://example.com/assets/favicon.ico', $captured['favicon']);
    }

    public function test_handle_adds_leading_slash_to_bare_relative_favicon(): void
    {
        Event::fake();
        Http::fake([
            'https://example.com/page' => Http::response(
                '<html><head><title>T</title>
                <link rel="icon" href="static/logo.png">
                </head></html>',
                200
            ),
            '*' => Http::response('', 500),
        ]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://example.com/page', $message))->handle();

        $this->assertSame('https://example.com/static/logo.png', $captured['favicon']);
    }

    // -----------------------------------------------------------------------
    // YouTube embed
    // -----------------------------------------------------------------------

    public function test_handle_sets_embed_html_for_youtube_watch_url(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response('<html><head><title>My Video</title></head></html>', 200)]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://www.youtube.com/watch?v=abc123', $message))->handle();

        $this->assertSame('video', $captured['type']);
        $this->assertStringContainsString('abc123', $captured['embed_html']);
    }

    public function test_handle_sets_embed_html_for_youtu_be_short_url(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response('<html><head><title>Short</title></head></html>', 200)]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://youtu.be/def456', $message))->handle();

        $this->assertSame('video', $captured['type']);
        $this->assertStringContainsString('def456', $captured['embed_html']);
    }

    // -----------------------------------------------------------------------
    // TikTok embed
    // -----------------------------------------------------------------------

    public function test_handle_sets_tiktok_embed_html_when_video_id_present(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response('<html><head><title>TikTok Video</title></head></html>', 200)]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://www.tiktok.com/@user/video/7123456789', $message))->handle();

        $this->assertSame('video', $captured['type']);
        $this->assertSame('TikTok', $captured['provider']);
        $this->assertStringContainsString('7123456789', $captured['embed_html']);
    }

    public function test_handle_does_not_set_tiktok_embed_when_url_has_no_video_id(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response('<html><head><title>Profile</title></head></html>', 200)]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://www.tiktok.com/@someuser', $message))->handle();

        $this->assertSame('link', $captured['type']);
        $this->assertNull($captured['embed_html']);
    }

    // -----------------------------------------------------------------------
    // Facebook video embed
    // -----------------------------------------------------------------------

    public function test_handle_sets_embed_html_for_facebook_video_url(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response('<html><head><title>FB Video</title></head></html>', 200)]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://www.facebook.com/user/videos/123', $message))->handle();

        $this->assertSame('video', $captured['type']);
        $this->assertNotNull($captured['embed_html']);
        $this->assertSame(config('crawler.default_images.facebook'), $captured['image']);
    }

    // -----------------------------------------------------------------------
    // Instagram image proxy
    // -----------------------------------------------------------------------

    public function test_handle_sets_instagram_image_as_proxy_route_url(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response('<html><head><title>Post</title></head></html>', 200)]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://www.instagram.com/p/CxAbCdEf/', $message))->handle();

        // route('image.proxy', ...) generates a URL containing '/proxy/image'
        $this->assertStringContainsString('proxy/image', $captured['image']);
    }

    // -----------------------------------------------------------------------
    // Color fallback
    // -----------------------------------------------------------------------

    public function test_handle_uses_provider_color_when_no_favicon(): void
    {
        Event::fake();
        Http::fake(['*' => Http::response('<html><head><title>Post</title></head></html>', 200)]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://www.reddit.com/r/test', $message))->handle();

        // provider = 'reddit' → config('crawler.colors.reddit') = '#ff4500'
        $this->assertSame(config('crawler.colors.reddit'), $captured['color']);
    }

    public function test_handle_uses_default_color_when_favicon_extension_is_ico(): void
    {
        Event::fake();
        Http::fake([
            'https://example.com/page' => Http::response(
                '<html><head><title>T</title>
                <link rel="icon" href="/favicon.ico">
                </head></html>',
                200
            ),
            // .ico → getDominantColor returns config default immediately, no HTTP call made
        ]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://example.com/page', $message))->handle();

        $this->assertSame(config('crawler.colors.default'), $captured['color']);
    }

    public function test_handle_uses_default_color_when_favicon_http_request_fails(): void
    {
        Event::fake();
        Http::fake([
            'https://example.com/page' => Http::response(
                '<html><head><title>T</title>
                <link rel="icon" href="/favicon.png">
                </head></html>',
                200
            ),
            '*' => Http::response('', 500), // getDominantColor HTTP call fails
        ]);

        $message = $this->makeMessage();
        $captured = null;
        $message->shouldReceive('update')
            ->once()
            ->andReturnUsing(function ($args) use (&$captured) {
                $captured = json_decode($args['metadata'], true)[0];
                return true;
            });

        (new LinkCrawlerJob('https://example.com/page', $message))->handle();

        $this->assertSame(config('crawler.colors.default'), $captured['color']);
    }

    // -----------------------------------------------------------------------
    // Exception handling
    // -----------------------------------------------------------------------

    public function test_handle_catches_exception_and_logs_error(): void
    {
        Log::spy();
        Http::fake(function () {
            throw new \RuntimeException('Connection refused');
        });

        $message = $this->makeMessage();
        $message->shouldReceive('update')->never();

        (new LinkCrawlerJob('https://example.com/broken', $message))->handle();

        Log::shouldHaveReceived('error')
            ->once()
            ->with(Mockery::on(fn($msg) => str_contains($msg, 'Connection refused')));

        // Mockery spy assertions are not counted by PHPUnit; this ensures the test is not risky
        $this->addToAssertionCount(1);
    }
}
