<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Favourite GIFs are shown as videos: `url` = the video sent in messages, `tiny_url` = the
     * picker preview, plus a poster image and the size (for the masonry grid).
     */
    public function up(): void
    {
        Schema::table('gifs', function (Blueprint $table) {
            $table->string('poster_url')->nullable()->after('tiny_url');
            $table->unsignedSmallInteger('width')->nullable()->after('poster_url');
            $table->unsignedSmallInteger('height')->nullable()->after('width');
        });
    }

    public function down(): void
    {
        Schema::table('gifs', function (Blueprint $table) {
            $table->dropColumn(['poster_url', 'width', 'height']);
        });
    }
};
