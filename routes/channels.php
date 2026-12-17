<?php

use App\Services\MatchmakingService;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id): bool {
    return (string) $user->id === (string) $id;
});

/*
|--------------------------------------------------------------------------
| Chikata Private Signaling & Room Channels
|--------------------------------------------------------------------------
| Anonymous guest peers authenticate via POST /chikata/broadcasting/auth
| using server-issued X-Peer-Id and X-Peer-Token headers. These channel
| guards also lock down Laravel's default /broadcasting/auth endpoint so
| authenticated users cannot hijack or eavesdrop on another peer's room.
*/
Broadcast::channel('chikata.peer.{peerId}', function ($user, string $peerId): bool {
    $requestPeerId = (string) request()->header('X-Peer-Id', '');
    $requestPeerToken = (string) request()->header('X-Peer-Token', '');

    if ($requestPeerId === '' || $requestPeerToken === '' || ! hash_equals($peerId, $requestPeerId)) {
        return false;
    }

    return app(MatchmakingService::class)->authorizePeer($requestPeerId, $requestPeerToken) !== null;
});

Broadcast::channel('chikata.room.{roomId}', function ($user, string $roomId): bool {
    $requestPeerId = (string) request()->header('X-Peer-Id', '');
    $requestPeerToken = (string) request()->header('X-Peer-Token', '');

    if ($requestPeerId === '' || $requestPeerToken === '') {
        return false;
    }

    $matchmaking = app(MatchmakingService::class);

    if ($matchmaking->authorizePeer($requestPeerId, $requestPeerToken) === null) {
        return false;
    }

    return $matchmaking->isPeerInRoom($requestPeerId, $roomId);
});
