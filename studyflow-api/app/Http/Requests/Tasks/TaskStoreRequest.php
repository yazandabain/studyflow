<?php

namespace App\Http\Requests\Tasks;

use App\Models\Subject;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class TaskStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:1', 'max:255'],
            'description' => ['nullable', 'string'],
            'subject_id' => ['nullable', 'integer', 'exists:subjects,id', $this->ownedSubjectRule()],
            'priority' => ['nullable', 'integer', 'between:1,3'],
            'due_date' => ['nullable', 'date'],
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
            $owned = Subject::where('id', $value)->where('user_id', $user->id)->exists();
            if (! $owned) {
                $fail('The selected subject does not belong to you.');
            }
        };
    }
}
