<?php

namespace App\Http\Controllers;

use App\Http\Requests\StudySessions\StudySessionStoreRequest;
use App\Http\Requests\StudySessions\StudySessionUpdateRequest;
use App\Models\StudySession;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;

class StudySessionController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return ['auth:sanctum'];
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = StudySession::query()
            ->with([
                'task:id,user_id,subject_id,title,priority,due_date,completed',
                'task.subject:id,user_id,name,color',
            ])
            ->orderBy('start_time');

        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        if ($request->filled('task_id')) {
            $query->where('task_id', (int) $request->query('task_id'));
        }
        if ($request->filled('from')) {
            $query->where('end_time', '>=', Carbon::parse($request->query('from')));
        }
        if ($request->filled('to')) {
            $query->where('start_time', '<=', Carbon::parse($request->query('to')));
        }

        return response()->json($query->get());
    }

    public function show(Request $request, StudySession $studySession): JsonResponse
    {
        $this->authorize('view', $studySession);

        $studySession->load([
            'task:id,user_id,subject_id,title,priority,due_date,completed',
            'task.subject:id,user_id,name,color',
        ]);

        return response()->json($studySession);
    }

    public function store(StudySessionStoreRequest $request): JsonResponse
    {
        $this->authorize('create', StudySession::class);

        $session = StudySession::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
        ]);

        $session->load([
            'task:id,user_id,subject_id,title,priority,due_date,completed',
            'task.subject:id,user_id,name,color',
        ]);

        return response()->json($session, 201);
    }

    public function update(StudySessionUpdateRequest $request, StudySession $studySession): JsonResponse
    {
        $this->authorize('update', $studySession);

        $studySession->fill($request->validated())->save();
        $studySession->load([
            'task:id,user_id,subject_id,title,priority,due_date,completed',
            'task.subject:id,user_id,name,color',
        ]);

        return response()->json($studySession);
    }

    public function destroy(Request $request, StudySession $studySession): JsonResponse
    {
        $this->authorize('delete', $studySession);

        $studySession->delete();

        return response()->json(null, 204);
    }
}
