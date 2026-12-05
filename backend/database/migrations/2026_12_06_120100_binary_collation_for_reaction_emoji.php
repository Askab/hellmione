<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * utf8mb4_unicode_ci treats many different emoji as equal, so grouping and comparing
 * reactions merged them (👍 = 😂). Compare emoji byte by byte instead.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        Schema::table('message_reactions', function (Blueprint $table) {
            $table->string('emoji', 64)->charset('utf8mb4')->collation('utf8mb4_bin')->change();
        });
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        Schema::table('message_reactions', function (Blueprint $table) {
            $table->string('emoji', 64)->charset('utf8mb4')->collation('utf8mb4_unicode_ci')->change();
        });
    }
};
