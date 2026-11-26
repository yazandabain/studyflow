<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PomodoroSession;
use App\Models\StudySession;
use App\Models\Subject;
use App\Models\Task;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;

class AdminStatsController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return ['auth:sanctum', 'can:is-admin'];
    }

    public function show(Request $request): JsonResponse
    {
        $weekAgo = CarbonImmutable::now()->subDays(7);

        return response()->json([
            'totals' => [
                'users' => User::count(),
                'admins' => User::where('role', 'admin')->count(),
                'students' => User::where('role', 'user')->count(),
                'subjects' => Subject::count(),
                'tasks' => Task::count(),
                'study_sessions' => StudySession::count(),
                'pomodoro_sessions' => PomodoroSession::count(),
            ],
            'last_7_days' => [
                'active_users' => User::where('last_login_at', '>=', $weekAgo)->count(),
                'sessions_created' => StudySession::where('created_at', '>=', $weekAgo)->count(),
                'pomodoros_logged' => PomodoroSession::where('created_at', '>=', $weekAgo)->count(),
                'tasks_completed' => Task::where('completed', true)
                    ->where('updated_at', '>=', $weekAgo)
                    ->count(),
            ],
        ]);
    }
}
