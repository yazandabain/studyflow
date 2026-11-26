<?php

namespace App\Http\Controllers;

use App\Http\Requests\Subjects\SubjectStoreRequest;
use App\Http\Requests\Subjects\SubjectUpdateRequest;
use App\Models\Subject;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;

class SubjectController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return ['auth:sanctum'];
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Subject::query()
            ->withCount('tasks')
            ->orderBy('name');

        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        return response()->json($query->get());
    }

    public function show(Request $request, Subject $subject): JsonResponse
    {
        $this->authorize('view', $subject);

        $subject->loadCount('tasks');

        return response()->json($subject);
    }

    public function store(SubjectStoreRequest $request): JsonResponse
    {
        $this->authorize('create', Subject::class);

        $subject = Subject::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
        ]);

        $subject->loadCount('tasks');

        return response()->json($subject, 201);
    }

    public function update(SubjectUpdateRequest $request, Subject $subject): JsonResponse
    {
        $this->authorize('update', $subject);

        $subject->fill($request->validated())->save();
        $subject->loadCount('tasks');

        return response()->json($subject);
    }

    public function destroy(Request $request, Subject $subject): JsonResponse
    {
        $this->authorize('delete', $subject);

        $subject->delete();

        return response()->json(null, 204);
    }
}
