<?php

return [

    'statuses' => [
        'available' => 1,
        'afk' => 2,
        'busy' => 3,
        'invisible' => 4,
        'gone-pooping' => 5,
        'gone-face-washing' => 6,
        'offline' => 7
    ],

    'settings' => [
        'menu' => [

            'profile' => [
                'name' => 'Profile',
                'icon' => 'fas fa-user',
                'link' => 'settings.profile'
            ],

            'password' => [
                'name' => 'Password',
                'icon' => 'fas fa-lock',
                'link' => '',
            ],

            'style' => [
                'name' => 'Style',
                'icon' => 'fas fa-palette',
                'link' => ''
            ],

            'emoticons' => [
                'name' => 'Emoticons',
                'icon' => 'fas fa-grin',
                'link' => ''
            ],

            'logout' => [
                'name' => 'Logout',
                'icon' => 'fas fa-sign-out-alt',
                'link' => ''
            ]
        ]
    ],

    'register' => [
        'is_active' => env('APP_REGISTRATION_ENABLED', false),

        'default_profile_picture_file_id' => 18,
        'default_cover_picture_file_id' => 22
    ]
];