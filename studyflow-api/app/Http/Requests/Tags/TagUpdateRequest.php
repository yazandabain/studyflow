<?php

namespace App\Http\Requests\Tags;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TagUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }
    public function rules(): array
    {
        $tag = $this->route('tag');
        $ownerId = $tag?->user_id ?? $this->user()->id;

        return [
            'name' => [
                'required',
                'string',
                'min:1',
                'max:50',
                Rule::unique('tags', 'name')
                    ->where(fn ($q) => $q->where('user_id', $ownerId))
                    ->ignore($tag?->id),
            ],
        ];
    }
    public function messages(): array
    {
        return [
            'name.unique' => 'You already have a tag with this name.',
        ];
    }
}
