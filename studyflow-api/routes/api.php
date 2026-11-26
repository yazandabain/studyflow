<?php

use App\Http\Controllers\Admin\AdminStatsController;
use App\Http\Controllers\Admin\AdminUserController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\PomodoroController;
use App\Http\Controllers\StreakController;
use App\Http\Controllers\StudySessionController;
use App\Http\Controllers\SubjectController;
use App\Http\Controllers\SubtaskController;
use App\Http\Controllers\TagController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\TaskTagController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [UserController::class, 'show']);
    Route::patch('/user', [UserController::class, 'update']);

    Route::apiResource('subjects', SubjectController::class);
    Route::apiResource('tags', TagController::class);
    Route::apiResource('tasks', TaskController::class);
    Route::apiResource('study-sessions', StudySessionController::class)
        ->parameters(['study-sessions' => 'study_session']);
    Route::apiResource('pomodoros', PomodoroController::class);

    Route::get('streak', [StreakController::class, 'show']);

    Route::get('tasks/{task}/subtasks', [SubtaskController::class, 'index']);
    Route::post('tasks/{task}/subtasks', [SubtaskController::class, 'store']);
    Route::get('subtasks/{subtask}', [SubtaskController::class, 'show']);
    Route::patch('subtasks/{subtask}', [SubtaskController::class, 'update']);
    Route::delete('subtasks/{subtask}', [SubtaskController::class, 'destroy']);

    Route::post('tasks/{task}/tags', [TaskTagController::class, 'store']);
    Route::delete('tasks/{task}/tags/{tag}', [TaskTagController::class, 'destroy']);

    Route::prefix('admin')->group(function () {
        Route::get('users', [AdminUserController::class, 'index']);
        Route::get('users/{id}', [AdminUserController::class, 'show'])->whereNumber('id');
        Route::delete('users/{id}', [AdminUserController::class, 'destroy'])->whereNumber('id');
        Route::get('stats', [AdminStatsController::class, 'show']);
    });
});
