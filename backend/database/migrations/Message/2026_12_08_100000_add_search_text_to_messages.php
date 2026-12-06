<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Plain text of a message for search (no HTML; custom emoticons as :name:, attachment names,
     * GIF title). utf8mb4_unicode_ci: case and accent insensitive ("kepek" finds "Képek").
     * Filled on save; existing rows by `php artisan app:index-message-search`.
     */
    public function up(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->text('search_text')->nullable()->collation('utf8mb4_unicode_ci')->after('message');
        });
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->dropColumn('search_text');
        });
    }
};
