<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * A GIF sent from the picker: { id, title, url, preview_url, poster_url, width, height }
     * (Klipy CDN videos, see GifPayload). Older GIF messages are <img> tags in `message`.
     */
    public function up(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->json('gif')->nullable()->after('message');
        });
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->dropColumn('gif');
        });
    }
};
