<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    protected string $table = 'gifs';

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create($this->table, function (Blueprint $table) {
            $table->id();
            $table->string('external_id')->unique(); // Tenor vagy Giphy ID (pl. "VvBmoRcyJyeYM")
            $table->string('url');                   // A GIF közvetlen URL-je
            $table->string('tiny_url')->nullable();  // Kisméretű verzió az előnézethez
            $table->string('title')->nullable();     // A GIF címe
            $table->string('slug')->nullable();      // A GIF címe slug-olva
			
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists($this->table);
    }
};