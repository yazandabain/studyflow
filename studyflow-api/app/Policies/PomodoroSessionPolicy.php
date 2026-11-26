<?php

namespace App\Policies;

use App\Models\PomodoroSession;
use App\Models\User;

class PomodoroSessionPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin() ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, PomodoroSession $pomodoroSession): bool
    {
        return $user->id === $pomodoroSession->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, PomodoroSession $pomodoroSession): bool
    {
        return $user->id === $pomodoroSession->user_id;
    }

    public function delete(User $user, PomodoroSession $pomodoroSession): bool
    {
        return $user->id === $pomodoroSession->user_id;
    }
}
