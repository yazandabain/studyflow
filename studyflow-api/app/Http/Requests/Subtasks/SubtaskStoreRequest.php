<?php

namespace App\Http\Requests\Subtasks;

use Illuminate\Foundation\Http\FormRequest;

class SubtaskStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:1', 'max:255'],
            'completed' => ['sometimes', 'boolean'],
        ];
    }
}
