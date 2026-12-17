<?php

namespace App\Http\Requests\Chikata;

use Illuminate\Foundation\Http\FormRequest;

class ReportPeerRequest extends FormRequest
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
            'room_id' => ['required', 'uuid'],
            'reason' => ['required', 'string', 'in:inappropriate,harassment,spam,other'],
        ];
    }
}
