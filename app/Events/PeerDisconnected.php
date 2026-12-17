<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PeerDisconnected implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public string $roomId,
        public string $peerId,
        public string $reason = 'left',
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
        return 'peer.disconnected';
    }

    /**
     * @return array{
     *     room_id: string,
     *     peer_id: string,
     *     reason: string
     * }
     */
    public function broadcastWith(): array
    {
        return [
            'room_id' => $this->roomId,
            'peer_id' => $this->peerId,
            'reason' => $this->reason,
        ];
    }
}
