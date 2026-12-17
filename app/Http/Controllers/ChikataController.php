<?php

namespace App\Http\Controllers;

use App\Events\ChatMessageSent;
use App\Events\WebRtcSignal;
use App\Http\Requests\Chikata\HeartbeatRequest;
use App\Http\Requests\Chikata\JoinQueueRequest;
use App\Http\Requests\Chikata\LeaveQueueRequest;
use App\Http\Requests\Chikata\ReportPeerRequest;
use App\Http\Requests\Chikata\SendChatMessageRequest;
use App\Http\Requests\Chikata\SignalRequest;
use App\Services\MatchmakingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ChikataController extends Controller
{
    public function __construct(public MatchmakingService $matchmaking) {}

    public function index(): Response
    {
        $broadcaster = config('broadcasting.default') === 'pusher' ? 'pusher' : 'reverb';

        $broadcastConfig = $broadcaster === 'pusher'
            ? [
                'broadcaster' => 'pusher',
                'key' => (string) config('broadcasting.connections.pusher.key', ''),
                'cluster' => (string) config('broadcasting.connections.pusher.options.cluster', 'ap1'),
            ]
            : [
                'broadcaster' => 'reverb',
                'key' => (string) config('broadcasting.connections.reverb.key', ''),
                'wsHost' => (string) config('broadcasting.connections.reverb.options.host', 'localhost'),
                'wsPort' => (int) config('broadcasting.connections.reverb.options.port', 8080),
                'wsScheme' => (string) config('broadcasting.connections.reverb.options.scheme', 'http'),
            ];

        return Inertia::render('welcome', [
            'waitingCount' => $this->matchmaking->getWaitingCount(),
            'broadcastConfig' => $broadcastConfig,
        ]);
    }

    public function register(Request $request): JsonResponse
    {
        return response()->json(
            $this->matchmaking->registerPeer((string) $request->ip()),
            201,
        );
    }

    public function join(JoinQueueRequest $request): JsonResponse
    {
        $peerId = $request->string('peer_id')->toString();
        $peerToken = $request->string('peer_token')->toString();

        if ($this->matchmaking->authorizePeer($peerId, $peerToken) === null) {
            return response()->json(['message' => 'Invalid peer session.'], 403);
        }

        /** @var list<string> $interests */
        $interests = array_values($request->array('interests'));

        $result = $this->matchmaking->enqueueOrMatch(
            peerId: $peerId,
            nickname: $request->input('nickname'),
            interests: $interests,
            gender: $request->string('gender', 'other')->toString(),
            prefer: $request->string('prefer', 'any')->toString(),
        );

        return response()->json($result);
    }

    public function leave(LeaveQueueRequest $request): JsonResponse
    {
        $peerId = $request->string('peer_id')->toString();
        $peerToken = $request->string('peer_token')->toString();

        if ($this->matchmaking->authorizePeer($peerId, $peerToken) === null) {
            return response()->json(['message' => 'Invalid peer session.'], 403);
        }

        $roomId = $request->filled('room_id') ? $request->string('room_id')->toString() : null;
        $reason = $request->string('reason', 'left')->toString();

        $this->matchmaking->leave($peerId, $roomId, $reason);

        return response()->json(['status' => 'left']);
    }

    public function heartbeat(HeartbeatRequest $request): JsonResponse
    {
        $peerId = $request->string('peer_id')->toString();
        $peerToken = $request->string('peer_token')->toString();

        if ($this->matchmaking->authorizePeer($peerId, $peerToken) === null) {
            return response()->json(['message' => 'Invalid peer session.'], 403);
        }

        return response()->json($this->matchmaking->heartbeat($peerId));
    }

    public function signal(SignalRequest $request): JsonResponse
    {
        $peerId = $request->string('peer_id')->toString();
        $peerToken = $request->string('peer_token')->toString();
        $roomId = $request->string('room_id')->toString();

        if ($this->matchmaking->authorizePeer($peerId, $peerToken) === null) {
            return response()->json(['message' => 'Invalid peer session.'], 403);
        }

        if (! $this->matchmaking->isPeerInRoom($peerId, $roomId)) {
            return response()->json(['message' => 'You are not a participant in this room.'], 403);
        }

        broadcast(new WebRtcSignal(
            roomId: $roomId,
            senderId: $peerId,
            type: $request->string('type')->toString(),
            payload: $request->sanitizedPayload(),
        ));

        return response()->json(['status' => 'sent']);
    }

    public function message(SendChatMessageRequest $request): JsonResponse
    {
        $peerId = $request->string('peer_id')->toString();
        $peerToken = $request->string('peer_token')->toString();
        $roomId = $request->string('room_id')->toString();

        $peer = $this->matchmaking->authorizePeer($peerId, $peerToken);

        if ($peer === null) {
            return response()->json(['message' => 'Invalid peer session.'], 403);
        }

        if (! $this->matchmaking->isPeerInRoom($peerId, $roomId)) {
            return response()->json(['message' => 'You are not a participant in this room.'], 403);
        }

        $messageId = (string) Str::uuid();
        $sentAt = now()->toIso8601String();
        $cleanMessage = trim($request->string('message')->toString());

        broadcast(new ChatMessageSent(
            roomId: $roomId,
            messageId: $messageId,
            senderId: $peerId,
            nickname: $peer['nickname'],
            message: $cleanMessage,
            sentAt: $sentAt,
        ));

        return response()->json([
            'id' => $messageId,
            'sent_at' => $sentAt,
        ]);
    }

    public function report(ReportPeerRequest $request): JsonResponse
    {
        $peerId = $request->string('peer_id')->toString();
        $peerToken = $request->string('peer_token')->toString();
        $roomId = $request->string('room_id')->toString();

        if ($this->matchmaking->authorizePeer($peerId, $peerToken) === null) {
            return response()->json(['message' => 'Invalid peer session.'], 403);
        }

        if (! $this->matchmaking->isPeerInRoom($peerId, $roomId)) {
            return response()->json(['message' => 'You are not a participant in this room.'], 403);
        }

        $outcome = $this->matchmaking->reportPartner(
            reporterPeerId: $peerId,
            roomId: $roomId,
            reason: $request->string('reason')->toString(),
        );

        return response()->json($outcome);
    }
}
