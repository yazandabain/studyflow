<?php

namespace App\Http\Requests\Pomodoros;

use App\Models\PomodoroSession;
use App\Models\Task;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class PomodoroUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }
    public function rules(): array
    {
        return [
            'task_id' => ['sometimes', 'required', 'integer', 'exists:tasks,id', $this->ownedTaskRule()],
            'duration_minutes' => ['sometimes', 'required', 'integer', 'min:1', 'max:600'],
            'started_at' => ['sometimes', 'required', 'date'],
            'ended_at' => ['sometimes', 'required', 'date', $this->endAfterStartRule()],
        ];
    }

    private function ownedTaskRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) {
            $user = $this->user();
            if ($user === null || $user->isAdmin()) {
                return;
            }
            $session = $this->route('pomodoro');
            $ownerId = $session instanceof PomodoroSession ? $session->user_id : $user->id;
            $exists = Task::where('id', $value)->where('user_id', $ownerId)->exists();
            if (! $exists) {
                $fail('The selected task does not belong to the session owner.');
            }
        };
    }

    private function endAfterStartRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) {
            $start = $this->input('started_at');
            $session = $this->route('pomodoro');
            if ($start === null && $session instanceof PomodoroSession) {
                $start = $session->started_at?->toIso8601String();
            }
            if ($start === null || $value === null) {
                return;
            }
            $startTs = strtotime((string) $start);
            $endTs = strtotime((string) $value);
            if ($startTs === false || $endTs === false || $endTs <= $startTs) {
                $fail('The end time must be after the start time.');
            }
        };
    }
}
