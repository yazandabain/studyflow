<?php

namespace App\Http\Controllers;

use App\Http\Requests\Tasks\TaskStoreRequest;
use App\Http\Requests\Tasks\TaskUpdateRequest;
use App\Models\Task;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;

class TaskController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return ['auth:sanctum'];
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Task::query()
            ->with(['subject:id,user_id,name,color', 'tags:id,user_id,name'])
            ->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('due_date')
            ->orderByDesc('created_at');

        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        if ($request->filled('subject_id')) {
            $query->where('subject_id', (int) $request->query('subject_id'));
        }

        if ($request->boolean('completed', null) !== null && $request->has('completed')) {
            $query->where('completed', $request->boolean('completed'));
        }

        if ($request->filled('priority')) {
            $query->where('priority', (int) $request->query('priority'));
        }

        $tagIds = (array) $request->query('tag_ids', []);
        $tagIds = array_values(array_filter(array_map('intval', $tagIds)));
        if ($tagIds) {
            $query->whereHas('tags', fn (Builder $q) => $q->whereIn('tags.id', $tagIds));
        }

        if ($request->filled('search')) {
            $search = trim((string) $request->query('search'));
            if ($search !== '') {
                $like = '%'.str_replace(['%', '_'], ['\\%', '\\_'], $search).'%';
                $query->where('title', 'like', $like);
            }
        }

        $list = $request->query('list');
        if ($list) {
            $tz = $user->timezone ?: 'UTC';
            $now = CarbonImmutable::now($tz);

            switch ($list) {
                case 'inbox':
                    $query->whereNull('subject_id');
                    break;
                case 'today':
                    $start = $now->startOfDay();
                    $end = $now->endOfDay();
                    $query->whereBetween('due_date', [$start->utc(), $end->utc()]);
                    break;
                case 'this_week':
                case 'week':
                    $start = $now->startOfWeek(CarbonImmutable::MONDAY);
                    $end = $now->endOfWeek(CarbonImmutable::SUNDAY);
                    $query->whereBetween('due_date', [$start->utc(), $end->utc()]);
                    break;
            }
        }

        $perPage = max(1, min(100, (int) $request->query('per_page', 20)));

        if ($request->boolean('paginate')) {
            return response()->json($query->paginate($perPage));
        }

        return response()->json($query->limit($perPage)->get());
    }

    public function show(Request $request, Task $task): JsonResponse
    {
        $this->authorize('view', $task);

        $task->load([
            'subject:id,user_id,name,color',
            'tags:id,user_id,name',
            'subtasks' => fn ($q) => $q->orderBy('id'),
        ]);

        return response()->json($task);
    }

    public function store(TaskStoreRequest $request): JsonResponse
    {
        $this->authorize('create', Task::class);

        $task = Task::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
        ]);

        $task->load(['subject:id,user_id,name,color', 'tags:id,user_id,name']);

        return response()->json($task, 201);
    }

    public function update(TaskUpdateRequest $request, Task $task): JsonResponse
    {
        $this->authorize('update', $task);

        $task->fill($request->validated())->save();
        $task->load([
            'subject:id,user_id,name,color',
            'tags:id,user_id,name',
            'subtasks' => fn ($q) => $q->orderBy('id'),
        ]);

        return response()->json($task);
    }

    public function destroy(Request $request, Task $task): JsonResponse
    {
        $this->authorize('delete', $task);

        $task->delete();

        return response()->json(null, 204);
    }
}
