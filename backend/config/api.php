<?php

return [
    
    'tenor' => [
        'key' => env('TENOR_KEY'),
        'limit' => env('TENOR_LIMIT', 50)
    ],
    'klipy' => [
        'trending-url' => env('KLIPY_TRENDING_URL'),
        'search-url' => env('KLIPY_SEARCH_URL'),
        'app-key' => env('KLIPY_APP_KEY'),
        'limit' => env('KLIPY_LIMIT', 50),
        'locale' => env('KLIPY_LOCALE', 'hu')
    ]
];