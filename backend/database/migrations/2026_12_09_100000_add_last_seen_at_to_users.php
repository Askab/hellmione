<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Presence: the last heartbeat of any open tab. Users without a recent one are shown offline
     * (app:prune-presence).
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('last_seen_at')->nullable()->after('user_preferred_status_id');
            $table->index(['user_status_id', 'last_seen_at']);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['user_status_id', 'last_seen_at']);
            $table->dropColumn('last_seen_at');
        });
    }
};
