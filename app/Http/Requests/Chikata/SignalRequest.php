<?php

namespace App\Http\Requests\Chikata;

use Illuminate\Foundation\Http\FormRequest;

class SignalRequest extends FormRequest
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
        $type = $this->string('type')->toString();

        $base = [
            'peer_id' => ['required', 'uuid'],
            'peer_token' => ['required', 'string', 'size:40'],
            'room_id' => ['required', 'uuid'],
            'type' => ['required', 'string', 'in:ready,offer,answer,ice-candidate,game,typing'],
            'payload' => ['nullable', 'array'],
        ];

        return match ($type) {
            'offer', 'answer' => [
                ...$base,
                'payload' => ['required', 'array'],
                'payload.type' => ['required', 'string', 'in:'.$type],
                'payload.sdp' => ['required', 'string', 'min:10', 'max:65536', 'starts_with:v=0'],
            ],
            'ice-candidate' => [
                ...$base,
                'payload' => ['required', 'array'],
                'payload.candidate' => ['required', 'string', 'max:1024'],
                'payload.sdpMid' => ['nullable', 'string', 'max:64'],
                'payload.sdpMLineIndex' => ['nullable', 'integer', 'min:0', 'max:16'],
                'payload.usernameFragment' => ['nullable', 'string', 'max:128'],
            ],
            'game' => [
                ...$base,
                'payload' => ['required', 'array'],
                'payload.action' => ['required', 'string', 'in:pick,next_round'],
                'payload.round' => ['required', 'integer', 'min:1', 'max:999'],
                'payload.choice' => ['required_if:payload.action,pick', 'nullable', 'string', 'in:rock,paper,scissors'],
            ],
            default => $base,
        };
    }

    /**
     * Return only whitelisted payload fields to prevent arbitrary data injection across peers.
     *
     * @return array<string, mixed>|null
     */
    public function sanitizedPayload(): ?array
    {
        $type = $this->string('type')->toString();
        $payload = $this->input('payload');

        if (! is_array($payload)) {
            return null;
        }

        return match ($type) {
            'offer', 'answer' => [
                'type' => (string) ($payload['type'] ?? $type),
                'sdp' => rtrim((string) preg_replace("/\r\n|\r|\n/", "\r\n", (string) ($payload['sdp'] ?? '')), "\r\n")."\r\n",
            ],
            'ice-candidate' => array_filter([
                'candidate' => (string) ($payload['candidate'] ?? ''),
                'sdpMid' => isset($payload['sdpMid']) ? (string) $payload['sdpMid'] : null,
                'sdpMLineIndex' => isset($payload['sdpMLineIndex']) ? (int) $payload['sdpMLineIndex'] : null,
                'usernameFragment' => isset($payload['usernameFragment']) ? (string) $payload['usernameFragment'] : null,
            ], fn (mixed $value): bool => $value !== null),
            'game' => array_filter([
                'action' => (string) ($payload['action'] ?? ''),
                'round' => (int) ($payload['round'] ?? 1),
                'choice' => isset($payload['choice']) ? (string) $payload['choice'] : null,
            ], fn (mixed $value): bool => $value !== null),
            default => null,
        };
    }
}
