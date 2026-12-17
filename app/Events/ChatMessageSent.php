<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ChatMessageSent implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public string $roomId,
        public string $messageId,
        public string $senderId,
        public string $nickname,
        public string $message,
        public string $sentAt,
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
        return 'chat.message';
    }

    /**
     * @return array{
     *     id: string,
     *     room_id: string,
     *     sender_id: string,
     *     nickname: string,
     *     message: string,
     *     sent_at: string
     * }
     */
    public function broadcastWith(): array
    {
        return [
            'id' => $this->messageId,
            'room_id' => $this->roomId,
            'sender_id' => $this->senderId,
            'nickname' => $this->nickname,
            'message' => $this->message,
            'sent_at' => $this->sentAt,
        ];
    }
}
