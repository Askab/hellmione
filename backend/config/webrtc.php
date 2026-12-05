<?php

/*
| Voice/video calls (WebRTC mesh: every participant connects to every other one).
*/

return [

    // STUN servers find the public address; TURN relays media when a direct
    // connection is impossible (strict NAT, mobile networks, company firewalls).
    'stun_urls' => array_filter(explode(',', env('WEBRTC_STUN_URLS', implode(',', [
        'stun:stun.l.google.com:19302',
        'stun:stun1.l.google.com:19302',
    ])))),

    'turn' => [
        // e.g. "turn:turn.example.com:3478,turns:turn.example.com:5349"
        'urls' => array_filter(explode(',', (string) env('WEBRTC_TURN_URLS', ''))),

        // coturn "use-auth-secret": short-lived credentials are generated per user
        'secret' => env('WEBRTC_TURN_SECRET'),
        'ttl' => (int) env('WEBRTC_TURN_TTL', 3600 * 6),

        // …or a static username/password
        'username' => env('WEBRTC_TURN_USERNAME'),
        'credential' => env('WEBRTC_TURN_CREDENTIAL'),
    ],

    // Mesh calls get heavy with many participants (each one sends to every other one)
    'max_participants' => (int) env('WEBRTC_MAX_PARTICIPANTS', 8),

    // Clients send a heartbeat every 15 s; silent participants are dropped after this
    'heartbeat_ttl' => 45,

    // How long an SDP waits in the mailbox for its recipient
    'signal_ttl' => 60,

    // Largest accepted SDP (bytes); video offers are a few KB
    'max_sdp_bytes' => 100_000,
];
