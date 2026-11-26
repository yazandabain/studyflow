<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TaskAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_tasks_require_authentication(): void
    {
        $this->getJson('/api/tasks')->assertUnauthorized();
    }

    public function test_task_listing_is_scoped_to_the_signed_in_user(): void
    {
        $user = User::factory()->create();
        $task = $user->tasks()->create(['title' => 'Review lecture notes']);
        User::factory()->create()->tasks()->create(['title' => 'Private study plan']);

        Sanctum::actingAs($user);

        $this->getJson('/api/tasks')->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $task->id);
    }

    public function test_regular_users_cannot_read_or_change_another_users_task(): void
    {
        $task = User::factory()->create()->tasks()->create(['title' => 'Private study plan']);

        Sanctum::actingAs(User::factory()->create());

        $this->getJson("/api/tasks/{$task->id}")->assertForbidden();
        $this->patchJson("/api/tasks/{$task->id}", ['title' => 'Other title'])->assertForbidden();
        $this->deleteJson("/api/tasks/{$task->id}")->assertForbidden();
        $this->assertDatabaseHas('tasks', ['id' => $task->id, 'title' => 'Private study plan']);
    }

    public function test_admin_stats_require_the_admin_role(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/admin/stats')->assertForbidden();

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->getJson('/api/admin/stats')->assertOk()->assertJsonStructure(['totals']);
    }
}
