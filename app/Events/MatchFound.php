<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MatchFound implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * @param  array{nickname: string, interests: list<string>}  $partner
     * @param  list<string>  $sharedInterests
     */
    public function __construct(
        public string $recipientPeerId,
        public string $roomId,
        public bool $initiator,
        public array $partner,
        public array $sharedInterests = [],
    ) {}

    /**
     * @return array<int, PrivateChannel>
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('chikata.peer.'.$this->recipientPeerId),
        ];
    }

    public function broadcastAs(): string
    {
        return 'match.found';
    }

    /**
     * @return array{
     *     room_id: string,
     *     initiator: bool,
     *     partner: array{nickname: string, interests: list<string>},
     *     shared_interests: list<string>
     * }
     */
    public function broadcastWith(): array
    {
        return [
            'room_id' => $this->roomId,
            'initiator' => $this->initiator,
            'partner' => $this->partner,
            'shared_interests' => $this->sharedInterests,
        ];
    }
}
