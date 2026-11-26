<?php

namespace App\Http\Requests\StudySessions;

use App\Models\Task;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class StudySessionStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }
    public function rules(): array
    {
        return [
            'task_id' => ['required', 'integer', 'exists:tasks,id', $this->ownedTaskRule()],
            'start_time' => ['required', 'date'],
            'end_time' => ['required', 'date', 'after:start_time'],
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
            $exists = Task::where('id', $value)->where('user_id', $user->id)->exists();
            if (! $exists) {
                $fail('The selected task does not belong to you.');
            }
        };
    }
    public function messages(): array
    {
        return [
            'end_time.after' => 'The end time must be after the start time.',
        ];
    }
}
