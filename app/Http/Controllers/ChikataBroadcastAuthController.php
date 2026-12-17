<?php

namespace App\Http\Controllers;

use App\Http\Requests\Chikata\BroadcastAuthRequest;
use App\Services\MatchmakingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

class ChikataBroadcastAuthController extends Controller
{
    public function __construct(public MatchmakingService $matchmaking) {}

    public function __invoke(BroadcastAuthRequest $request): JsonResponse
    {
        $peerId = (string) $request->header('X-Peer-Id', '');
        $peerToken = (string) $request->header('X-Peer-Token', '');

        if ($peerId === '' || $peerToken === '') {
            return response()->json(['message' => 'Missing peer credentials.'], 403);
        }

        if ($this->matchmaking->authorizePeer($peerId, $peerToken) === null) {
            return response()->json(['message' => 'Invalid peer credentials.'], 403);
        }

        $channelName = $request->string('channel_name')->toString();
        $socketId = $request->string('socket_id')->toString();

        if (! $this->canAccessChannel($peerId, $channelName)) {
            return response()->json(['message' => 'Unauthorized channel subscription.'], 403);
        }

        $connection = config('broadcasting.default') === 'pusher' ? 'pusher' : 'reverb';
        $key = (string) config("broadcasting.connections.{$connection}.key", '');
        $secret = (string) config("broadcasting.connections.{$connection}.secret", '');

        $signature = hash_hmac('sha256', "{$socketId}:{$channelName}", $secret);

        return response()->json([
            'auth' => "{$key}:{$signature}",
        ]);
    }

    private function canAccessChannel(string $peerId, string $channelName): bool
    {
        if (Str::startsWith($channelName, 'private-chikata.peer.')) {
            $requestedPeerId = Str::after($channelName, 'private-chikata.peer.');

            return hash_equals($peerId, $requestedPeerId);
        }

        if (Str::startsWith($channelName, 'private-chikata.room.')) {
            $roomId = Str::after($channelName, 'private-chikata.room.');

            return $this->matchmaking->isPeerInRoom($peerId, $roomId);
        }

        return false;
    }
}
