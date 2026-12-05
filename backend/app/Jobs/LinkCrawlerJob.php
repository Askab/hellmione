<?php

namespace App\Jobs;

use App\Models\Message;
use App\Events\PrivateWebsocket;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Http;
use Log;

class LinkCrawlerJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        protected string $url,
        protected Message $message,
    ) {}

    public function handle(): void
    {
        try {
            // 1. Letöltés a rendszer curl-jével (nyers stringként)
            $url = escapeshellarg($this->url);
            $url = trim($url,"\"'");

            //If it's an image
            if (preg_match('/\.(jpg|jpeg|png|gif|svg|webp|bmp)/', $url)) {

                $metadata = [
                    'type' => 'image',
                    'url' => $url,
                ];

                $this->updateMetadata($metadata);

                broadcast(new PrivateWebsocket($this->message->author->id, [
                    'error' => false,
                    'data' => [
                        'metadata' => $metadata,
                        'type' => 'message.embed',
                        'message' => $this->message,
                    ]
                ]));

                return;
            }

            $html = Http::get($url)->body();

            if (!$html) return;

            // 2. Cím kinyerése Regex-szel
            preg_match('/<title>(.*?)<\/title>/is', $html, $titleMatches);
            $title = $titleMatches[1] ?? 'Link';
			
			// --- FAVICON KINYERÉSE ---
			preg_match('/<link[^>]*rel=["\'](?:shortcut )?icon["\'][^>]*href=["\'](.*?)["\']/is', $html, $favMatch);
			$favicon = $favMatch[1] ?? null;

            if($favicon && preg_match('/^https?/', $favicon) == false) {
                $favicon = ($favicon[0] != '/') ? '/' . $favicon : $favicon;

                $favicon = parse_url($this->url, PHP_URL_SCHEME) . "://" . parse_url($this->url, PHP_URL_HOST) . $favicon;
            }

            // 3. Open Graph adatok kinyerése manuálisan
            $image = $this->getMeta($html, 'og:image');
            $description = $this->getMeta($html, 'og:description');
            
            $metadata = [
                'title' => html_entity_decode($title),
				'favicon'	=> $favicon,
                'description' => html_entity_decode($description),
                'image' => $image,
                'url' => $this->url,
                'provider' => $this->getProviderName(),
                'type' => 'link',
                'embed_html' => null
            ];

            // 4. TikTok specifikus ID kinyerése és Embed gyártás
            if (str_contains($this->url, 'tiktok.com')) {

                if (preg_match('/video\/(\d+)/', $this->url, $m)) {
                    $videoId = $m[1];
                    
                    // 2. Favicon generálása (Google API, hiba nélkül)
                    $favicon = "https://www.google.com/s2/favicons?domain=tiktok.com&sz=32";

                    // 3. A Discord által is használt tiszta lejátszó kód összeállítása
                    // Hozzáadtuk a Discord-féle 'utm_source=discord.gg' paramétert is
                    $iframe = str_replace('{videoId}', $m[1], config('crawler.embedded_players.tiktok'));
                    
                    $metadata['embed_html'] = $iframe;
                    $metadata['type'] = 'video';
                    $metadata['provider'] = 'TikTok';
                    $metadata['favicon'] = $favicon;
                }
            }

            // YouTube specifikus ID kinyerése
            if (preg_match('/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/', $this->url, $m)) {
                $iframe = str_replace('{videoId}', $m[1], config('crawler.embedded_players.youtube'));
                $metadata['embed_html'] = $iframe;
                $metadata['type'] = 'video';
                $metadata['title'] = $this->getMeta($html, 'og:title') ?? 'YouTube';
                $metadata['provider'] = 'YouTube';
                $metadata['image'] = $this->getMeta($html, 'og:image');
            }

            //DailyMotion specifikus ID kinyerése
            if (str_contains($this->url, 'dailymotion.com') || str_contains($this->url, 'dai.ly')) {
                // 1. ID kinyerése az URL-ből
                preg_match('/dailymotion.com\/video\/([\w]+)/', $this->url, $matches);
                $videoId = $matches[1] ?? null;

                if ($videoId) {
                    // 2. oEmbed API hívása (gyors JSON, nincs dekompressziós galiba)
                    $apiUrl = str_replace('{url}', $this->url, config('crawler.urls.daily_motion'));
                    $json = shell_exec("curl -L -s " . escapeshellarg($apiUrl));
                    $data = json_decode($json, true);

                    if ($data) {
                        $iframe = str_replace('{videoId}', $videoId, config('crawler.embedded_players.dailymotion'));

                        $metadata['title'] = $data['title'] ?? 'DailyMotion';
                        $metadata['embed_html'] = $data['html'] ?? $iframe;
                        $metadata['type'] = 'video';
                        $metadata['image'] = $data['thumbnail_url'] ?? null;
                        $metadata['description'] = ($data['author_name'] ?? 'Unknown');
                    }
                }
            }

            // Instagram specifikus ID kinyerése
            if (str_contains($this->url, 'instagram.com')) {
                $cleanUrl = strtok($this->url, '?');
                $cleanUrl = rtrim($cleanUrl, '/');

                // Az Instagram "titkos" media végpontja, ami visszaadja a képet
                $instagramImageUrl = str_replace('{imageUrl}', $cleanUrl, config('crawler.urls.instagram'));

                $proxyUrl = route('image.proxy', ['url' => $instagramImageUrl]);

                $metadata['image'] = $proxyUrl;
            }

            //Facebook video
            if (str_contains($this->url, 'facebook.com') && str_contains($this->url, 'video')) {

                $videoUrl = str_replace('{url}', $this->url, config('crawler.urls.facebook_video'));

                $metadata['embed_html'] = str_replace('{url}', $videoUrl, config('crawler.embedded_players.facebook'));
                $metadata['type'] = 'video';
                $metadata['image'] = config('crawler.default_images.facebook');
            }

            /**
             * Favicon dominant color
             */
            $defaultColor = config('crawler.colors.default');
            if($metadata['favicon']){
                $metadata['color'] = $this->getDominantColor($metadata['favicon']);
            }

            // Fallback (By provider)
            if(! isset($metadata['color']) || $metadata['color'] == $defaultColor){

                $metadata['color'] = config('crawler.colors.' . strtolower($metadata['provider'])) ?? config('crawler.colors.default');
            }

            // Mentés
            if ($metadata['title']) {

                $this->updateMetadata($metadata);

                foreach($this->message->group->members as $member){
                    
                    broadcast(new PrivateWebsocket($member->id, [
                        'error' => false,
                        'data' => [
                            'metadata' => $metadata,
                            'type' => 'message.embed',
                            'message' => $this->message,
                        ]
                    ]));
                }   
            }

        } catch (\Exception $e) {
            Log::error("Manuális Crawler hiba: " . $e->getMessage());
        }
    }

    private function updateMetadata(array $metadata) {

        Message::withoutTimestamps(function () use ($metadata) {
            $this->message->refresh();

            if($this->message->metadata == null){
                $this->message->metadata = json_encode([]);
            }

            $this->message->metadata = json_decode((string)$this->message->metadata, true);

            $metadata = array_merge($this->message->metadata ?? [], [ $metadata ]);

            $this->message->update(['metadata' => json_encode($metadata)]);
        });
    }

    private function getMeta($html, $property) {
        preg_match('/<meta[^>]*property=["\']' . preg_quote($property) . '["\'][^>]*content=["\'](.*?)["\']/is', $html, $m);
        if (!$m) preg_match('/<meta[^>]*content=["\'](.*?)["\'][^>]*property=["\']' . preg_quote($property) . '["\']/is', $html, $m);
        return $m[1] ?? null;
    }

    private function getProviderName() {
        $host = parse_url($this->url, PHP_URL_HOST);
        return preg_replace('/\.[\w]{2,4}$/', '', str_replace('www.', '', $host));
    }

    private function getDominantColor($url) {
        try {
            // 1. Gyors ellenőrzés a kiterjesztésre, mielőtt bármit töltenénk
            $extension = strtolower(pathinfo(parse_url($url, PHP_URL_PATH), PATHINFO_EXTENSION));
            if ($extension === 'ico') {
                return config('crawler.colors.default'); // Fallback a problémás formátumhoz
            }

            // 2. Letöltés timeout-tal
            $response = Http::timeout(3)->get($url);
            
            if ($response->failed() || empty($response->body())) {
                return config('crawler.colors.default');
            }

            $imageData = $response->body();

            // 3. Tartalmi ellenőrzés (MIME-típus) - ha a kiterjesztés hazudna
            $finfo = new \finfo(FILEINFO_MIME_TYPE);
            $mimeType = $finfo->buffer($imageData);
            
            // Ha mégis ICO lenne a tartalom, vagy nem kép, akkor stop
            if (str_contains($mimeType, 'icon') || !str_starts_with($mimeType, 'image/')) {
                return config('crawler.colors.default');
            }

            // 4. Kép létrehozása GD-vel (csak PNG, JPG, WebP jut el ide)
            $image = @imagecreatefromstring($imageData);
            if (!$image) return config('crawler.colors.default');

            // 5. 1x1-es átlagolás
            $tmp = imagecreatetruecolor(1, 1);
            
            // Átlátszóság kezelése (PNG-khez)
            imagealphablending($tmp, false);
            imagesavealpha($tmp, true);
            
            imagecopyresampled($tmp, $image, 0, 0, 0, 0, 1, 1, imagesx($image), imagesy($image));
            $rgb = imagecolorat($tmp, 0, 0);

            // Erőforrások takarítása
            imagedestroy($image);
            imagedestroy($tmp);

            return sprintf('#%02x%02x%02x', ($rgb >> 16) & 0xFF, ($rgb >> 8) & 0xFF, $rgb & 0xFF);
            
        } catch (\Exception $e) {
            Log::error("Crawler job Exception: " . $e->getMessage());
            return config('crawler.colors.default');
        }
    }
}