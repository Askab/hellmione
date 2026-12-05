<?php

return [

    'iceServers' => [

        'urls' => [
            'stun:stun.l.google.com:19302',
            'stun:stun1.l.google.com:19302',
            'stun:stun2.l.google.com:19302',
            'stun:stun3.l.google.com:19302',
            'stun:stun4.l.google.com:19302',
        ],
        
    ],

    'time' => [
        'gap' => [
            'minutes' => 3,
            'seconds' => 10
        ],
    ],

    'sdp' => [
        'maxSizeWithoutCache' => 9790, // 9.7 KB
    ],
];