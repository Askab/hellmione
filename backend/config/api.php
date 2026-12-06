<?php

return [

    'tenor' => [
        'key' => env('TENOR_KEY'),
        'limit' => env('TENOR_LIMIT', 50),
    ],
    'klipy' => [
        'trending-url' => env('KLIPY_TRENDING_URL'),
        'search-url' => env('KLIPY_SEARCH_URL'),
        'app-key' => env('KLIPY_APP_KEY'),
        'limit' => env('KLIPY_LIMIT', 50),
        'locale' => env('KLIPY_LOCALE', 'hu'),

        // GIFs in messages may only come from these hosts (https)
        'media_hosts' => ['static.klipy.com'],

        // Category tiles on the picker's start page (each shows its first search result)
        'categories' => [
            'hello', 'lol', 'love', 'happy birthday', 'yes', 'no', 'thank you', 'sad',
            'wow', 'dance', 'facepalm', 'good night', 'hug', 'angry', 'cat', 'party',
        ],
    ],
];
