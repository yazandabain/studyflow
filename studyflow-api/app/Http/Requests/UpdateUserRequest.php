<?php

namespace App\Http\Requests;

use DateTimeZone;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'min:1', 'max:255'],
            'daily_pomodoro_goal' => ['sometimes', 'required', 'integer', 'min:1', 'max:1440'],
            'timezone' => ['sometimes', 'required', 'string', $this->ianaTimezoneRule()],
        ];
    }

    private function ianaTimezoneRule(): ValidationRule
    {
        return new class implements ValidationRule {
            public function validate(string $attribute, mixed $value, \Closure $fail): void
            {
                if (! is_string($value) || ! in_array($value, DateTimeZone::listIdentifiers(), true)) {
                    $fail('The :attribute must be a valid IANA timezone identifier.');
                }
            }
        };
    }
}
