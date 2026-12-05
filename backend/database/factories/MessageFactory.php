<?php

namespace Database\Factories;

use App\Models\Message;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Message>
 */
class MessageFactory extends Factory
{
    /**
     * The name of the factory's corresponding model.
     *
     * @var class-string<\Illuminate\Database\Eloquent\Model>
     */
    protected $model = Message::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => fake()->numberBetween(1, 2),
            'group_id' => fake()->numberBetween(1, 2),
            'message' => fake()->text(rand(100, 650)),
            'created_at' => fake()->dateTimeBetween('-1 week', 'now')->setTimezone(new \DateTimeZone('Europe/Budapest')),
            'updated_at' => fake()->dateTimeBetween('-1 week', 'now')->setTimezone(new \DateTimeZone('Europe/Budapest')),
        ];
    }
}
