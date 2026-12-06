<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Chat attachments: the name shown to users, the detected MIME type, and a flag for
     * files uploaded to be sent in a message (unsent ones are visible to their uploader only).
     */
    public function up(): void
    {
        Schema::table('files', function (Blueprint $table) {
            $table->string('original_name')->nullable()->after('name');
            $table->string('mime', 150)->nullable()->after('ext');
            $table->boolean('is_attachment')->default(false)->after('size');
            $table->index(['is_attachment', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::table('files', function (Blueprint $table) {
            $table->dropIndex(['is_attachment', 'created_at']);
            $table->dropColumn(['original_name', 'mime', 'is_attachment']);
        });
    }
};
