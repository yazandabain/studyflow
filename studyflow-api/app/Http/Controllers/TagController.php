<?php

namespace App\Http\Controllers;

use App\Http\Requests\Tags\TagStoreRequest;
use App\Http\Requests\Tags\TagUpdateRequest;
use App\Models\Tag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;

class TagController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return ['auth:sanctum'];
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Tag::query()->orderBy('name');
        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        return response()->json($query->get());
    }

    public function show(Request $request, Tag $tag): JsonResponse
    {
        $this->authorize('view', $tag);

        return response()->json($tag);
    }

    public function store(TagStoreRequest $request): JsonResponse
    {
        $this->authorize('create', Tag::class);

        $tag = Tag::create([
            'user_id' => $request->user()->id,
            'name' => $request->validated('name'),
        ]);

        return response()->json($tag, 201);
    }

    public function update(TagUpdateRequest $request, Tag $tag): JsonResponse
    {
        $this->authorize('update', $tag);

        $tag->fill($request->validated())->save();

        return response()->json($tag);
    }

    public function destroy(Request $request, Tag $tag): JsonResponse
    {
        $this->authorize('delete', $tag);

        $tag->delete();

        return response()->json(null, 204);
    }
}
