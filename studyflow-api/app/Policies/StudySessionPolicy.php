<?php

namespace App\Policies;

use App\Models\StudySession;
use App\Models\User;

class StudySessionPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin() ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, StudySession $studySession): bool
    {
        return $user->id === $studySession->user_id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, StudySession $studySession): bool
    {
        return $user->id === $studySession->user_id;
    }

    public function delete(User $user, StudySession $studySession): bool
    {
        return $user->id === $studySession->user_id;
    }
}
