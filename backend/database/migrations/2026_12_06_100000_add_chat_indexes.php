<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Indexes for the chat queries (group list counters, latest message, message paging,
 * membership checks). The original tables had none besides primary keys.
 */
return new class extends Migration
{
    /**
     * table => [index name => columns]
     */
    private array $indexes = [
        'messages' => [
            'messages_group_id_id_index' => ['group_id', 'id'],
            'messages_group_id_created_at_index' => ['group_id', 'created_at'],
        ],
        'groups_users_connections' => [
            'guc_user_id_group_id_index' => ['user_id', 'group_id'],
            'guc_group_id_user_id_index' => ['group_id', 'user_id'],
        ],
        'message_mentions' => [
            'message_mentions_message_id_index' => ['message_id'],
            'message_mentions_mentioned_user_id_index' => ['mentioned_user_id'],
        ],
        'messages_files_connections' => [
            'messages_files_connections_message_id_index' => ['message_id'],
        ],
        'message_reactions' => [
            'message_reactions_message_id_index' => ['message_id'],
        ],
        'profile_pictures' => [
            'profile_pictures_pictureable_index' => ['profile_pictureable_type', 'profile_pictureable_id'],
        ],
        'cover_pictures' => [
            'cover_pictures_pictureable_index' => ['cover_pictureable_type', 'cover_pictureable_id'],
        ],
    ];

    public function up(): void
    {
        foreach ($this->indexes as $table => $indexes) {
            Schema::table($table, function (Blueprint $blueprint) use ($indexes) {
                foreach ($indexes as $name => $columns) {
                    $blueprint->index($columns, $name);
                }
            });
        }
    }

    public function down(): void
    {
        foreach ($this->indexes as $table => $indexes) {
            Schema::table($table, function (Blueprint $blueprint) use ($indexes) {
                foreach (array_keys($indexes) as $name) {
                    $blueprint->dropIndex($name);
                }
            });
        }
    }
};
