<?php

namespace App\Http\Controllers;

use App\Http\Requests\Subtasks\SubtaskStoreRequest;
use App\Http\Requests\Subtasks\SubtaskUpdateRequest;
use App\Models\Subtask;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;

class SubtaskController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return ['auth:sanctum'];
    }

    public function index(Request $request, Task $task): JsonResponse
    {
        $this->authorize('view', $task);

        return response()->json(
            $task->subtasks()->orderBy('id')->get(),
        );
    }

    public function show(Request $request, Subtask $subtask): JsonResponse
    {
        $this->authorize('view', $subtask);

        return response()->json($subtask);
    }

    public function store(SubtaskStoreRequest $request, Task $task): JsonResponse
    {
        $this->authorize('update', $task);

        $subtask = $task->subtasks()->create($request->validated());

        return response()->json($subtask, 201);
    }

    public function update(SubtaskUpdateRequest $request, Subtask $subtask): JsonResponse
    {
        $this->authorize('update', $subtask);

        $subtask->fill($request->validated())->save();

        return response()->json($subtask);
    }

    public function destroy(Request $request, Subtask $subtask): JsonResponse
    {
        $this->authorize('delete', $subtask);

        $subtask->delete();

        return response()->json(null, 204);
    }
}
