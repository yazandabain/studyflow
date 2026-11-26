<?php

namespace App\Http\Controllers;

use App\Http\Requests\Pomodoros\PomodoroStoreRequest;
use App\Http\Requests\Pomodoros\PomodoroUpdateRequest;
use App\Models\PomodoroSession;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;

class PomodoroController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return ['auth:sanctum'];
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = PomodoroSession::query()
            ->with([
                'task:id,user_id,subject_id,title,priority,due_date,completed',
                'task.subject:id,user_id,name,color',
            ])
            ->orderByDesc('started_at');

        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        if ($request->filled('task_id')) {
            $query->where('task_id', (int) $request->query('task_id'));
        }
        if ($request->filled('from')) {
            $query->where('started_at', '>=', Carbon::parse($request->query('from')));
        }
        if ($request->filled('to')) {
            $query->where('started_at', '<=', Carbon::parse($request->query('to')));
        }

        return response()->json($query->get());
    }

    public function show(Request $request, PomodoroSession $pomodoro): JsonResponse
    {
        $this->authorize('view', $pomodoro);

        $pomodoro->load([
            'task:id,user_id,subject_id,title,priority,due_date,completed',
            'task.subject:id,user_id,name,color',
        ]);

        return response()->json($pomodoro);
    }

    public function store(PomodoroStoreRequest $request): JsonResponse
    {
        $this->authorize('create', PomodoroSession::class);

        $session = PomodoroSession::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
        ]);

        $session->load([
            'task:id,user_id,subject_id,title,priority,due_date,completed',
            'task.subject:id,user_id,name,color',
        ]);

        return response()->json($session, 201);
    }

    public function update(PomodoroUpdateRequest $request, PomodoroSession $pomodoro): JsonResponse
    {
        $this->authorize('update', $pomodoro);

        $pomodoro->fill($request->validated())->save();
        $pomodoro->load([
            'task:id,user_id,subject_id,title,priority,due_date,completed',
            'task.subject:id,user_id,name,color',
        ]);

        return response()->json($pomodoro);
    }

    public function destroy(Request $request, PomodoroSession $pomodoro): JsonResponse
    {
        $this->authorize('delete', $pomodoro);

        $pomodoro->delete();

        return response()->json(null, 204);
    }
}
