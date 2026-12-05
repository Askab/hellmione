<?php

return [
    'storage_upload_path' => 'uploads',
    'storage_user_upload_path' => 'uploads/users/{id}',

    'max_file_size' => (1000000 * 200), // 1MB * 200 = 200MB

    'accepted_mimes' => [
        'png'   => 'image/png',
        'jpg'   => 'image/jpg',
        'jpeg'  => 'image/jpeg',
        'gif'   => 'image/gif',
        'doc'   => 'application/msword',
        'docx'  => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'pdf'   => 'application/pdf',
        'xlsx'  => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'xls'   => 'application/vnd.ms-excel',
        'rtf'   => 'application/rtf',
        'svg'   => 'image/svg+xml',
        'zip'   => 'application/zip',
        'webp'  => 'image/webp',
        'mp4'   => 'video/mp4',
        'mp3'   => 'audio/mpeg',
        'ogg'   => 'audio/ogg',
        'wav'   => 'audio/wav'
    ],
];