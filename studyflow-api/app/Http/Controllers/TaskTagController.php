<?php

namespace App\Http\Controllers;

use App\Http\Requests\Tags\AssignTagsRequest;
use App\Models\Tag;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;

class TaskTagController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return ['auth:sanctum'];
    }

    public function store(AssignTagsRequest $request, Task $task): JsonResponse
    {
        $this->authorize('update', $task);

        $task->tags()->syncWithoutDetaching($request->validated('tag_ids'));

        return response()->json($task->tags()->orderBy('name')->get());
    }

    public function destroy(Request $request, Task $task, Tag $tag): JsonResponse
    {
        $this->authorize('update', $task);
        $this->authorize('view', $tag);

        $task->tags()->detach($tag->id);

        return response()->json(null, 204);
    }
}
