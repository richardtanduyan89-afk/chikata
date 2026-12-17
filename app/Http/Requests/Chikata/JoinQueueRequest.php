<?php

namespace App\Http\Requests\Chikata;

use Illuminate\Foundation\Http\FormRequest;

class JoinQueueRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $nickname = $this->input('nickname');
        $interests = $this->input('interests');

        $sanitizedInterests = is_array($interests)
            ? array_values(array_filter(
                array_map(
                    fn (mixed $tag): string => is_string($tag) ? $this->sanitizePlainText($tag) : '',
                    $interests,
                ),
                fn (string $tag): bool => $tag !== '',
            ))
            : [];

        $this->merge([
            'nickname' => is_string($nickname) ? $this->sanitizePlainText($nickname) : null,
            'interests' => $sanitizedInterests,
        ]);
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'peer_id' => ['required', 'uuid'],
            'peer_token' => ['required', 'string', 'size:40'],
            'nickname' => ['required', 'string', 'min:2', 'max:30'],
            'gender' => ['nullable', 'string', 'in:boy,girl,other'],
            'prefer' => ['nullable', 'string', 'in:any,boy,girl'],
            'interests' => ['nullable', 'array', 'max:8'],
            'interests.*' => ['string', 'max:24'],
        ];
    }

    private function sanitizePlainText(string $value): string
    {
        $stripped = strip_tags($value);
        $cleaned = preg_replace('/[\x00-\x1F\x7F]/u', '', $stripped) ?? '';

        return trim($cleaned);
    }
}
