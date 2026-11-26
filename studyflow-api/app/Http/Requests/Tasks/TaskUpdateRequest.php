<?php

namespace App\Http\Requests\Tasks;

use App\Models\Subject;
use App\Models\Task;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class TaskUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }
    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'min:1', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'subject_id' => ['sometimes', 'nullable', 'integer', 'exists:subjects,id', $this->ownedSubjectRule()],
            'priority' => ['sometimes', 'nullable', 'integer', 'between:1,3'],
            'due_date' => ['sometimes', 'nullable', 'date'],
            'completed' => ['sometimes', 'boolean'],
        ];
    }

    private function ownedSubjectRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) {
            if ($value === null) {
                return;
            }
            $user = $this->user();
            if ($user->isAdmin()) {
                return;
            }
            $task = $this->route('task');
            $ownerId = $task instanceof Task ? $task->user_id : $user->id;
            $owned = Subject::where('id', $value)->where('user_id', $ownerId)->exists();
            if (! $owned) {
                $fail('The selected subject does not belong to the task owner.');
            }
        };
    }
}
