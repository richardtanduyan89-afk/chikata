<?php

namespace App\Http\Requests\Chikata;

use Illuminate\Foundation\Http\FormRequest;

class HeartbeatRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'peer_id' => ['required', 'uuid'],
            'peer_token' => ['required', 'string', 'size:40'],
        ];
    }
}
