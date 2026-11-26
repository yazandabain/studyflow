<?php

namespace App\Http\Requests\StudySessions;

use App\Models\StudySession;
use App\Models\Task;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class StudySessionUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }
    public function rules(): array
    {
        return [
            'task_id' => ['sometimes', 'required', 'integer', 'exists:tasks,id', $this->ownedTaskRule()],
            'start_time' => ['sometimes', 'required', 'date'],
            'end_time' => ['sometimes', 'required', 'date', $this->endAfterStartRule()],
            'completed' => ['sometimes', 'boolean'],
        ];
    }

    private function ownedTaskRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) {
            $user = $this->user();
            if ($user === null || $user->isAdmin()) {
                return;
            }
            $session = $this->route('study_session');
            $ownerId = $session instanceof StudySession ? $session->user_id : $user->id;
            $exists = Task::where('id', $value)->where('user_id', $ownerId)->exists();
            if (! $exists) {
                $fail('The selected task does not belong to the session owner.');
            }
        };
    }

    private function endAfterStartRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) {
            $start = $this->input('start_time');
            $session = $this->route('study_session');
            if ($start === null && $session instanceof StudySession) {
                $start = $session->start_time?->toIso8601String();
            }
            if ($start === null || $value === null) {
                return;
            }
            try {
                $startTs = strtotime((string) $start);
                $endTs = strtotime((string) $value);
            } catch (\Throwable) {
                return;
            }
            if ($startTs === false || $endTs === false || $endTs <= $startTs) {
                $fail('The end time must be after the start time.');
            }
        };
    }
}
