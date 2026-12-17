<?php

namespace App\Http\Requests\Chikata;

use Illuminate\Foundation\Http\FormRequest;

class LeaveQueueRequest extends FormRequest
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
            'room_id' => ['nullable', 'uuid'],
            'reason' => ['nullable', 'string', 'in:left,skipped,closed'],
        ];
    }
}
