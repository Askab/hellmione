<?php

namespace App\Http\Controllers\Api\Common;

use App\Http\Controllers\Controller;
use App\Services\Interfaces\Common\IConfigService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Serves link-preview images from hosts that block hotlinking (Instagram, Facebook).
 * Only https URLs on the allowed hosts are fetched, so it can't be used to reach
 * internal addresses (SSRF) or as an open proxy.
 */
class ImageProxyController extends Controller
{
    private const ALLOWED_HOST_SUFFIXES = ['instagram.com', 'cdninstagram.com', 'facebook.com', 'fbcdn.net'];

    private const MAX_BYTES = 10 * 1024 * 1024;

    public function __construct(
        protected IConfigService $configService
    ) {}

    public function proxy(Request $request): Response
    {
        $url = (string) $request->query('url', '');

        abort_unless(self::isAllowed($url), 422, 'This URL can not be proxied.');

        try {
            $response = Http::timeout(10)
                ->withoutRedirecting()
                ->withHeaders([
                    'User-Agent' => $this->configService->getConfigValue('crawler.user_agent'),
                    'Accept' => 'image/avif,image/webp,image/apng,image/*;q=0.8',
                    'Referer' => 'https://www.facebook.com/',
                ])
                ->get($url);
        } catch (Throwable $e) {
            Log::warning('Image proxy request failed', ['url' => $url, 'error' => $e->getMessage()]);
            abort(502);
        }

        $type = (string) $response->header('Content-Type');

        abort_if($response->failed() || ! str_starts_with($type, 'image/') || str_contains($type, 'svg'), 404);
        abort_if(strlen($response->body()) > self::MAX_BYTES, 413);

        return response($response->body(), 200, [
            'Content-Type' => $type,
            'Cache-Control' => 'private, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public static function isAllowed(string $url): bool
    {
        $parts = parse_url($url);

        if (($parts['scheme'] ?? null) !== 'https' || empty($parts['host']) || isset($parts['user']) || isset($parts['port'])) {
            return false;
        }

        $host = strtolower($parts['host']);

        foreach (self::ALLOWED_HOST_SUFFIXES as $suffix) {
            if ($host === $suffix || str_ends_with($host, '.'.$suffix)) {
                return true;
            }
        }

        return false;
    }
}
