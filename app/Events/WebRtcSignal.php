<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class WebRtcSignal implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * @param  array<string, mixed>|null  $payload
     */
    public function __construct(
        public string $roomId,
        public string $senderId,
        public string $type,
        public ?array $payload = null,
    ) {}

    /**
     * @return array<int, PrivateChannel>
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('chikata.room.'.$this->roomId),
        ];
    }

    public function broadcastAs(): string
    {
        return 'webrtc.signal';
    }

    /**
     * @return array{
     *     room_id: string,
     *     sender_id: string,
     *     type: string,
     *     payload: array<string, mixed>|null
     * }
     */
    public function broadcastWith(): array
    {
        return [
            'room_id' => $this->roomId,
            'sender_id' => $this->senderId,
            'type' => $this->type,
            'payload' => $this->payload,
        ];
    }
}
