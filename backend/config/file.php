<?php

return [
    'storage_upload_path' => 'uploads',
    'storage_user_upload_path' => 'uploads/users/{id}',

    'max_file_size' => (1000000 * 200), // 1MB * 200 = 200MB

    'accepted_mimes' => [
        'png' => 'image/png',
        'jpg' => 'image/jpg',
        'jpeg' => 'image/jpeg',
        'gif' => 'image/gif',
        'doc' => 'application/msword',
        'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'pdf' => 'application/pdf',
        'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'xls' => 'application/vnd.ms-excel',
        'rtf' => 'application/rtf',
        'svg' => 'image/svg+xml',
        'zip' => 'application/zip',
        'webp' => 'image/webp',
        'mp4' => 'video/mp4',
        'mp3' => 'audio/mpeg',
        'ogg' => 'audio/ogg',
        'wav' => 'audio/wav',
        'webm' => 'video/webm',
        'm4a' => 'audio/mp4',
        'flac' => 'audio/flac',
    ],

    // Text and source code: previewed in the chat (syntax highlighted), always served as
    // text/plain so a shared .html/.svg/.js never runs on our origin
    'text_extensions' => [
        'txt', 'md', 'log', 'csv', 'tsv', 'json', 'xml', 'yml', 'yaml', 'toml', 'ini', 'conf',
        'js', 'jsx', 'mjs', 'ts', 'tsx', 'php', 'py', 'rb', 'java', 'kt', 'swift', 'go', 'rs',
        'c', 'h', 'cpp', 'hpp', 'cs', 'dart', 'lua', 'pl', 'r', 'sql', 'sh', 'bash', 'bat',
        'ps1', 'css', 'scss', 'less', 'html', 'htm', 'vue', 'svelte', 'diff', 'patch',
    ],

    // Chat attachments
    'max_attachments' => 10,
    // Files window of a conversation (GET groups/{id}/files): rows per page
    'files_window_page_size' => 50,
    // Uploaded but never sent attachments are deleted after this (app:prune-pending-attachments)
    'pending_attachment_ttl_hours' => 24,
];
