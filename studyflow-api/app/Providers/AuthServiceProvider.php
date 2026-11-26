<?php

namespace App\Providers;

use App\Models\PomodoroSession;
use App\Models\StudySession;
use App\Models\Subject;
use App\Models\Subtask;
use App\Models\Tag;
use App\Models\Task;
use App\Models\User;
use App\Policies\PomodoroSessionPolicy;
use App\Policies\StudySessionPolicy;
use App\Policies\SubjectPolicy;
use App\Policies\SubtaskPolicy;
use App\Policies\TagPolicy;
use App\Policies\TaskPolicy;
use Illuminate\Foundation\Support\Providers\AuthServiceProvider as ServiceProvider;
use Illuminate\Support\Facades\Gate;

class AuthServiceProvider extends ServiceProvider
{
    protected $policies = [
        Subject::class => SubjectPolicy::class,
        Task::class => TaskPolicy::class,
        Subtask::class => SubtaskPolicy::class,
        Tag::class => TagPolicy::class,
        StudySession::class => StudySessionPolicy::class,
        PomodoroSession::class => PomodoroSessionPolicy::class,
    ];

    public function boot(): void
    {
        $this->registerPolicies();

        Gate::define('is-admin', fn (User $user) => $user->role === 'admin');
    }
}
