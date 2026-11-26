<?php

namespace App\Http\Requests\Tags;

use App\Models\Task;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class AssignTagsRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        $task = $this->route('task');

        if ($user === null || ! $task instanceof Task) {
            return false;
        }

        return $user->isAdmin() || $user->id === $task->user_id;
    }
    public function rules(): array
    {
        return [
            'tag_ids' => ['required', 'array', 'min:1'],
            'tag_ids.*' => ['integer', 'exists:tags,id', $this->ownedTagRule()],
        ];
    }

    private function ownedTagRule(): Closure
    {
        $user = $this->user();

        return function (string $attribute, mixed $value, Closure $fail) use ($user) {
            if ($user->isAdmin()) {
                return;
            }

            $task = $this->route('task');
            $ownerId = $task instanceof Task ? $task->user_id : $user->id;

            $exists = \App\Models\Tag::where('id', $value)
                ->where('user_id', $ownerId)
                ->exists();

            if (! $exists) {
                $fail("The tag at $attribute does not belong to you.");
            }
        };
    }
}
