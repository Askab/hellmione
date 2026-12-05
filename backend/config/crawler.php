<?php

return [
    'user_agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',

    'urls' => [
        'instagram' => '{imageUrl}/media/?size=l',
        'daily_motion' => 'https://www.dailymotion.com/services/oembed?url={url}',
        'facebook_video' => 'https://www.facebook.com/plugins/video.php?href={url}',
    ],

    'default_images' => [
        'facebook' => 'https://static.xx.fbcdn.net/rsrc.php/yb/r/HpEiFYDux5j.webp',
    ],

    'embedded_players' => [

        'youtube' => '<iframe src="https://www.youtube.com/embed/{videoId}?autoplay=1" style="width:100%;aspect-ratio:16/9;border:none;" allowfullscreen></iframe>',

        'tiktok' => '<iframe 
                        src="https://www.tiktok.com/player/v1/{videoId}?utm_source=discord.gg" 
                        class="tiktok-player"
                        allow="autoplay; fullscreen" 
                        frameborder="0" 
                        scrolling="no" 
                        sandbox="allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts allow-fullscreen" 
                        style="width: 100%; aspect-ratio: 9/16; max-height: 600px; border-radius: 8px;"
                        allowfullscreen>
                    </iframe>',

        'twitch' => 'https://player.twitch.tv/?parent=localhost&parent=localhost&parent=localhost&parent=localhost',

        'vimeo' => 'https://player.vimeo.com/video/',
        
        'dailymotion' => '<iframe 
                        src="https://www.dailymotion.com/embed/video/{videoId}?autoplay=1&mute=0" 
                        width="100%" 
                        height="100%" 
                        style="aspect-ratio: 16/9; border:none;" 
                        allow="autoplay; fullscreen; picture-in-picture" 
                        allowfullscreen>
                    </iframe>',

        'facebook' => '<iframe src="{url}" class="facebook-video-iframe" style="width:100%;aspect-ratio:16/9;border:none;" allowfullscreen allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"></iframe>',
    ],

    'colors' => [
        'default'   => '#1e1f22',

        'facebook'  => '#1877F2',
        'youtube'   => '#ff0000',
        'tiktok'    => '#000000',
        'spotify'   => '#1DB954',
        'soundcloud'=> '#ff5500',
        'twitch'    => '#6441a5',
        'reddit'    => '#ff4500',
        'instagram' => '#e4405f',
        'google'    => '#4285f4',
        'gemini'    => '#4285f4',
        'steam'     => '#135D90',
        'ncore'     => '#5F0000',
    ]
];