<?php

namespace App\Http\Controllers;

use App\Services\StreakService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;

class StreakController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return ['auth:sanctum'];
    }

    public function show(Request $request, StreakService $streaks): JsonResponse
    {
        return response()->json($streaks->summary($request->user()));
    }
}
