<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\StreakService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class AdminUserController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return ['auth:sanctum', 'can:is-admin'];
    }

    public function index(Request $request, StreakService $streaks): JsonResponse
    {
        $request->validate([
            'sort' => ['nullable', Rule::in(['name', 'tasks_count', 'current_streak', 'joined'])],
        ]);

        $sort = $request->query('sort', 'name');

        $users = User::query()
            ->withCount(['subjects', 'tasks', 'studySessions', 'pomodoroSessions'])
            ->get();

        $payload = $users->map(function (User $user) use ($streaks) {
            $summary = $streaks->summary($user);

            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'daily_pomodoro_goal' => $user->daily_pomodoro_goal,
                'timezone' => $user->timezone,
                'last_login_at' => $user->last_login_at,
                'created_at' => $user->created_at,
                'subjects_count' => (int) $user->subjects_count,
                'tasks_count' => (int) $user->tasks_count,
                'study_sessions_count' => (int) $user->study_sessions_count,
                'pomodoro_sessions_count' => (int) $user->pomodoro_sessions_count,
                'current_streak' => $summary['current_streak'],
                'longest_streak' => $summary['longest_streak'],
            ];
        });

        $sorted = match ($sort) {
            'tasks_count' => $payload->sortByDesc('tasks_count')->values(),
            'current_streak' => $payload->sortByDesc('current_streak')->values(),
            'joined' => $payload->sortBy('created_at')->values(),
            default => $payload->sortBy(fn ($u) => mb_strtolower($u['name']))->values(),
        };

        return response()->json($sorted->all());
    }

    public function show(Request $request, int $id, StreakService $streaks): JsonResponse
    {
        $user = User::query()
            ->withCount(['subjects', 'tasks', 'studySessions', 'pomodoroSessions'])
            ->findOrFail($id);

        $summary = $streaks->summary($user);

        $subjects = $user->subjects()
            ->withCount('tasks')
            ->orderBy('name')
            ->get(['id', 'name', 'color', 'created_at']);

        $recentTasks = $user->tasks()
            ->with('subject:id,name,color')
            ->orderByDesc('updated_at')
            ->limit(10)
            ->get(['id', 'subject_id', 'title', 'priority', 'completed', 'due_date', 'updated_at']);

        $recentSessions = $user->studySessions()
            ->with('task:id,title,subject_id')
            ->orderByDesc('start_time')
            ->limit(10)
            ->get(['id', 'task_id', 'start_time', 'end_time', 'completed']);

        $recentPomodoros = $user->pomodoroSessions()
            ->with('task:id,title,subject_id')
            ->orderByDesc('started_at')
            ->limit(10)
            ->get(['id', 'task_id', 'duration_minutes', 'started_at', 'ended_at']);

        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'daily_pomodoro_goal' => $user->daily_pomodoro_goal,
            'timezone' => $user->timezone,
            'last_login_at' => $user->last_login_at,
            'created_at' => $user->created_at,
            'subjects_count' => (int) $user->subjects_count,
            'tasks_count' => (int) $user->tasks_count,
            'study_sessions_count' => (int) $user->study_sessions_count,
            'pomodoro_sessions_count' => (int) $user->pomodoro_sessions_count,
            'current_streak' => $summary['current_streak'],
            'longest_streak' => $summary['longest_streak'],
            'today_minutes' => $summary['today_minutes'],
            'goal_met_today' => $summary['goal_met_today'],
            'subjects' => $subjects,
            'recent_tasks' => $recentTasks,
            'recent_sessions' => $recentSessions,
            'recent_pomodoros' => $recentPomodoros,
        ]);
    }

    public function destroy(Request $request, int $id): Response
    {
        $user = User::findOrFail($id);

        if ($user->id === $request->user()->id) {
            return response()->json([
                'message' => 'Admins cannot delete their own account.',
            ], 422);
        }

        $user->delete();

        return response()->noContent();
    }
}
