<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * 10 characters were too short for custom emoticons (":name:") and for some
 * emoji ZWJ sequences (e.g. couples with skin tones).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('message_reactions', function (Blueprint $table) {
            $table->string('emoji', 64)->change();
            $table->index(['user_id', 'emoji'], 'message_reactions_user_id_emoji_index');
        });
    }

    public function down(): void
    {
        Schema::table('message_reactions', function (Blueprint $table) {
            $table->dropIndex('message_reactions_user_id_emoji_index');
            $table->string('emoji', 10)->change();
        });
    }
};
