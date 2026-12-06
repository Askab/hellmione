<?php

namespace App\Enums;

/**
 * Sortable columns of a group's Files window (keyset paging: SQL expression + link id).
 */
enum GroupFileSortEnum: string
{
    case NAME = 'name';

    case SIZE = 'size';

    case DATE = 'date';

    case UPLOADER = 'uploader';

    /**
     * Never NULL, so the keyset comparison works on every row.
     * (files.size is a string column holding KB: compared as a number.)
     */
    public function expression(): string
    {
        return match ($this) {
            self::NAME => 'COALESCE(files.original_name, files.name)',
            self::SIZE => 'CAST(COALESCE(files.size, 0) AS DECIMAL(20,4))',
            self::DATE => 'messages.created_at',
            self::UPLOADER => "COALESCE(users.name, '')",
        };
    }

    /**
     * Newest/largest first, names A→Z.
     */
    public function defaultDirection(): string
    {
        return match ($this) {
            self::NAME, self::UPLOADER => 'asc',
            self::SIZE, self::DATE => 'desc',
        };
    }
}
