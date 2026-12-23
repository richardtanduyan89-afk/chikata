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
            'type' => ['required', 'string', 'in:ready,offer,answer,ice-candidate,ice-batch,game,typing,media'],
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
            'ice-batch' => [
                ...$base,
                'payload' => ['required', 'array'],
                'payload.candidates' => ['required', 'array', 'min:1', 'max:30'],
                'payload.candidates.*.candidate' => ['required', 'string', 'max:1024'],
                'payload.candidates.*.sdpMid' => ['nullable', 'string', 'max:64'],
                'payload.candidates.*.sdpMLineIndex' => ['nullable', 'integer', 'min:0', 'max:16'],
                'payload.candidates.*.usernameFragment' => ['nullable', 'string', 'max:128'],
            ],
            'game' => [
                ...$base,
                'payload' => ['required', 'array'],
                'payload.game' => ['nullable', 'string', 'in:rps,ttt,tod,chess,henyo,tot,c4,wyr,mem,flag'],
                'payload.action' => ['required', 'string', 'in:pick,next_round,move,reset,draw,switch,cooldown,expand,collapse,correct,skip,sync'],
                'payload.round' => ['nullable', 'integer', 'min:1', 'max:999'],
                'payload.choice' => ['nullable', 'string', 'in:rock,paper,scissors,truth,dare,a,b,red,green'],
                'payload.cell' => ['nullable', 'integer', 'min:0', 'max:4095'],
                'payload.prompt' => ['nullable', 'string', 'max:240'],
            ],
            'media' => [
                ...$base,
                'payload' => ['required', 'array'],
                'payload.camera_off' => ['required', 'boolean'],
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
            'ice-batch' => [
                'candidates' => array_values(array_map(
                    fn (mixed $item): array => is_array($item) ? array_filter([
                        'candidate' => (string) ($item['candidate'] ?? ''),
                        'sdpMid' => isset($item['sdpMid']) ? (string) $item['sdpMid'] : null,
                        'sdpMLineIndex' => isset($item['sdpMLineIndex']) ? (int) $item['sdpMLineIndex'] : null,
                        'usernameFragment' => isset($item['usernameFragment']) ? (string) $item['usernameFragment'] : null,
                    ], fn (mixed $value): bool => $value !== null) : [],
                    is_array($payload['candidates'] ?? null) ? $payload['candidates'] : [],
                )),
            ],
            'game' => array_filter([
                'game' => isset($payload['game']) ? (string) $payload['game'] : null,
                'action' => (string) ($payload['action'] ?? ''),
                'round' => isset($payload['round']) ? (int) $payload['round'] : null,
                'choice' => isset($payload['choice']) ? (string) $payload['choice'] : null,
                'cell' => isset($payload['cell']) ? (int) $payload['cell'] : null,
                'prompt' => isset($payload['prompt']) ? trim(strip_tags((string) $payload['prompt'])) : null,
            ], fn (mixed $value): bool => $value !== null),
            'media' => [
                'camera_off' => (bool) ($payload['camera_off'] ?? false),
            ],
            default => null,
        };
    }
}
