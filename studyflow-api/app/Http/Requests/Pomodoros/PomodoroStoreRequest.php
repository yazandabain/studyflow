<?php

namespace App\Http\Requests\Pomodoros;

use App\Models\Task;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class PomodoroStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }
    public function rules(): array
    {
        return [
            'task_id' => ['required', 'integer', 'exists:tasks,id', $this->ownedTaskRule()],
            'duration_minutes' => ['required', 'integer', 'min:1', 'max:600'],
            'started_at' => ['required', 'date'],
            'ended_at' => ['required', 'date', 'after:started_at'],
        ];
    }

    private function ownedTaskRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) {
            $user = $this->user();
            if ($user === null || $user->isAdmin()) {
                return;
            }
            $exists = Task::where('id', $value)->where('user_id', $user->id)->exists();
            if (! $exists) {
                $fail('The selected task does not belong to you.');
            }
        };
    }
    public function messages(): array
    {
        return [
            'ended_at.after' => 'The end time must be after the start time.',
        ];
    }
}
