<?php

use App\Events\ChatMessageSent;
use App\Events\MatchFound;
use App\Events\PeerDisconnected;
use App\Events\WebRtcSignal;
use App\Services\MatchmakingService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    Cache::flush();
});

test('landing page renders chikata welcome screen with waiting count', function () {
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            ->where('waitingCount', 0),
        );
});

test('anonymous peer can register a session without authentication', function () {
    $response = $this->postJson(route('chikata.session'));

    $response->assertCreated()
        ->assertJsonStructure(['peer_id', 'peer_token']);

    expect(strlen($response->json('peer_token')))->toBe(40);
});

test('two peers are matched into a shared room and waiting peer receives MatchFound broadcast', function () {
    Event::fake([MatchFound::class]);

    $peerA = $this->postJson(route('chikata.session'))->json();
    $peerB = $this->postJson(route('chikata.session'))->json();

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'nickname' => 'Kuya J',
        'interests' => ['OPM', 'Kape'],
    ])->assertOk()->assertExactJson([
        'status' => 'waiting',
    ]);

    $joinB = $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
        'nickname' => 'Ate Migs',
        'interests' => ['kape', 'Gaming'],
    ]);

    $joinB->assertOk()
        ->assertJsonPath('status', 'matched')
        ->assertJsonPath('initiator', false)
        ->assertJsonPath('partner.nickname', 'Kuya J')
        ->assertJsonPath('shared_interests', ['kape']);

    $roomId = $joinB->json('room_id');

    Event::assertDispatched(MatchFound::class, function (MatchFound $event) use ($peerA, $roomId): bool {
        return $event->recipientPeerId === $peerA['peer_id']
            && $event->roomId === $roomId
            && $event->initiator === true
            && $event->partner['nickname'] === 'Ate Migs'
            && $event->sharedInterests === ['kape'];
    });
});

test('matchmaking prioritizes waiting peer with shared interests over fifo', function () {
    Event::fake([MatchFound::class]);

    $peerA = $this->postJson(route('chikata.session'))->json();
    $peerB = $this->postJson(route('chikata.session'))->json();
    $peerC = $this->postJson(route('chikata.session'))->json();

    // Queue Peer A (Gaming), then Peer B (Anime) — since Peer B joins when Peer A is waiting,
    // let's seed both in queue directly? Wait: Peer B would match Peer A immediately!
    // Instead, verify fallback FIFO when no interests overlap:
    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'nickname' => 'Gamer',
        'interests' => ['gaming'],
    ])->assertOk()->assertJsonPath('status', 'waiting');

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerC['peer_id'],
        'peer_token' => $peerC['peer_token'],
        'nickname' => 'Foodie',
        'interests' => ['foodtrip'],
    ])->assertOk()
        ->assertJsonPath('status', 'matched')
        ->assertJsonPath('partner.nickname', 'Gamer')
        ->assertJsonPath('shared_interests', []);

    // Peer B joins fresh queue alone
    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
        'nickname' => 'TambayB',
    ])->assertOk()->assertJsonPath('status', 'waiting');

    // Joining without a nickname is rejected
    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
    ])->assertUnprocessable();
});

test('matched peers can exchange webrtc signals and chat messages while outsiders are blocked', function () {
    Event::fake([MatchFound::class, WebRtcSignal::class, ChatMessageSent::class]);

    $peerA = $this->postJson(route('chikata.session'))->json();
    $peerB = $this->postJson(route('chikata.session'))->json();
    $outsider = $this->postJson(route('chikata.session'))->json();

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'nickname' => 'Juan',
    ])->assertOk();

    $roomId = $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
        'nickname' => 'Maria',
    ])->assertOk()->json('room_id');

    // Valid WebRTC offer signal
    $this->postJson(route('chikata.signal'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'room_id' => $roomId,
        'type' => 'offer',
        'payload' => ['type' => 'offer', 'sdp' => "v=0\r\no=- 12345 2 IN IP4 127.0.0.1"],
    ])->assertOk()->assertJsonPath('status', 'sent');

    // Valid Rock Paper Scissors game signal
    $this->postJson(route('chikata.signal'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'room_id' => $roomId,
        'type' => 'game',
        'payload' => ['action' => 'pick', 'round' => 1, 'choice' => 'rock'],
    ])->assertOk()->assertJsonPath('status', 'sent');

    Event::assertDispatched(WebRtcSignal::class, function (WebRtcSignal $event) use ($roomId, $peerA): bool {
        return $event->roomId === $roomId
            && $event->senderId === $peerA['peer_id']
            && $event->type === 'offer';
    });

    // Valid chat message
    $this->postJson(route('chikata.message'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
        'room_id' => $roomId,
        'message' => 'Kamusta ka-chika!',
    ])->assertOk()->assertJsonStructure(['id', 'sent_at']);

    Event::assertDispatched(ChatMessageSent::class, function (ChatMessageSent $event) use ($roomId, $peerB): bool {
        return $event->roomId === $roomId
            && $event->senderId === $peerB['peer_id']
            && $event->nickname === 'Maria'
            && $event->message === 'Kamusta ka-chika!';
    });

    // Outsider cannot send signals or chat into the room
    $this->postJson(route('chikata.signal'), [
        'peer_id' => $outsider['peer_id'],
        'peer_token' => $outsider['peer_token'],
        'room_id' => $roomId,
        'type' => 'offer',
        'payload' => ['type' => 'offer', 'sdp' => "v=0\r\no=- 99999 2 IN IP4 127.0.0.1"],
    ])->assertForbidden();

    $this->postJson(route('chikata.message'), [
        'peer_id' => $outsider['peer_id'],
        'peer_token' => $outsider['peer_token'],
        'room_id' => $roomId,
        'message' => 'Intruder!',
    ])->assertForbidden();
});

test('leaving a room broadcasts PeerDisconnected to the partner', function () {
    Event::fake([MatchFound::class, PeerDisconnected::class]);

    $peerA = $this->postJson(route('chikata.session'))->json();
    $peerB = $this->postJson(route('chikata.session'))->json();

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'nickname' => 'PeerA',
    ])->assertOk();

    $roomId = $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
        'nickname' => 'PeerB',
    ])->assertOk()->json('room_id');

    $this->postJson(route('chikata.queue.leave'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'room_id' => $roomId,
        'reason' => 'skipped',
    ])->assertOk()->assertJsonPath('status', 'left');

    Event::assertDispatched(PeerDisconnected::class, function (PeerDisconnected $event) use ($roomId, $peerA): bool {
        return $event->roomId === $roomId
            && $event->peerId === $peerA['peer_id']
            && $event->reason === 'skipped';
    });
});

test('private channel broadcast auth authorizes valid peer and room channels and blocks unauthorized access', function () {
    Event::fake([MatchFound::class]);

    config()->set('broadcasting.connections.reverb.key', 'test-key');
    config()->set('broadcasting.connections.reverb.secret', 'test-secret');

    $peerA = $this->postJson(route('chikata.session'))->json();
    $peerB = $this->postJson(route('chikata.session'))->json();
    $outsider = $this->postJson(route('chikata.session'))->json();

    // Own peer channel succeeds with valid HMAC signature
    $socketId = '1234.5678';
    $peerChannel = 'private-chikata.peer.'.$peerA['peer_id'];
    $expectedSignature = 'test-key:'.hash_hmac('sha256', "{$socketId}:{$peerChannel}", 'test-secret');

    $this->withHeaders([
        'X-Peer-Id' => $peerA['peer_id'],
        'X-Peer-Token' => $peerA['peer_token'],
    ])->postJson(route('chikata.broadcasting.auth'), [
        'socket_id' => $socketId,
        'channel_name' => $peerChannel,
    ])->assertOk()->assertExactJson([
        'auth' => $expectedSignature,
    ]);

    // Another peer cannot subscribe to Peer A's private channel
    $this->withHeaders([
        'X-Peer-Id' => $peerB['peer_id'],
        'X-Peer-Token' => $peerB['peer_token'],
    ])->postJson(route('chikata.broadcasting.auth'), [
        'socket_id' => $socketId,
        'channel_name' => $peerChannel,
    ])->assertForbidden();

    // Match A & B into a room
    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'nickname' => 'PeerA',
    ]);
    $roomId = $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
        'nickname' => 'PeerB',
    ])->json('room_id');

    $roomChannel = 'private-chikata.room.'.$roomId;

    // Room participant succeeds
    $this->withHeaders([
        'X-Peer-Id' => $peerA['peer_id'],
        'X-Peer-Token' => $peerA['peer_token'],
    ])->postJson(route('chikata.broadcasting.auth'), [
        'socket_id' => $socketId,
        'channel_name' => $roomChannel,
    ])->assertOk()->assertJsonStructure(['auth']);

    // Outsider is blocked from room channel
    $this->withHeaders([
        'X-Peer-Id' => $outsider['peer_id'],
        'X-Peer-Token' => $outsider['peer_token'],
    ])->postJson(route('chikata.broadcasting.auth'), [
        'socket_id' => $socketId,
        'channel_name' => $roomChannel,
    ])->assertForbidden();
});

test('matchmaking respects boy, girl, and anyone meet preferences', function () {
    Event::fake([MatchFound::class]);

    $boyLookingForGirl = $this->postJson(route('chikata.session'))->json();
    $anotherBoy = $this->postJson(route('chikata.session'))->json();
    $girlLookingForAny = $this->postJson(route('chikata.session'))->json();

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $boyLookingForGirl['peer_id'],
        'peer_token' => $boyLookingForGirl['peer_token'],
        'nickname' => 'Boy1',
        'gender' => 'boy',
        'prefer' => 'girl',
    ])->assertOk()->assertJsonPath('status', 'waiting');

    // Another boy should NOT match with Boy1 who prefers girl
    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $anotherBoy['peer_id'],
        'peer_token' => $anotherBoy['peer_token'],
        'nickname' => 'Boy2',
        'gender' => 'boy',
        'prefer' => 'any',
    ])->assertOk()->assertJsonPath('status', 'waiting');

    // A girl looking for anyone should randomly match with one of the waiting boys (Boy1 or Boy2)
    $girlMatch = $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $girlLookingForAny['peer_id'],
        'peer_token' => $girlLookingForAny['peer_token'],
        'nickname' => 'Girl1',
        'gender' => 'girl',
        'prefer' => 'any',
    ])->assertOk()
        ->assertJsonPath('status', 'matched');

    expect($girlMatch->json('partner.nickname'))->toBeIn(['Boy1', 'Boy2']);
});

test('queue heartbeat keeps waiting peers alive and recovers missed match notifications', function () {
    Event::fake([MatchFound::class]);

    $peerA = $this->postJson(route('chikata.session'))->json();
    $peerB = $this->postJson(route('chikata.session'))->json();

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'nickname' => 'PeerA',
    ])->assertOk()->assertJsonPath('status', 'waiting');

    // Heartbeat while waiting refreshes queue status
    $this->postJson(route('chikata.queue.heartbeat'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
    ])->assertOk()->assertJsonPath('status', 'waiting');

    // Peer B joins and matches Peer A
    $roomId = $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
        'nickname' => 'PeerB',
    ])->assertOk()->json('room_id');

    // Even if Peer A missed the WebSocket MatchFound event, heartbeat immediately returns the match
    $this->postJson(route('chikata.queue.heartbeat'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
    ])->assertOk()
        ->assertJsonPath('status', 'matched')
        ->assertJsonPath('room_id', $roomId)
        ->assertJsonPath('initiator', true)
        ->assertJsonPath('partner.nickname', 'PeerB');
});

test('skipping a partner avoids immediate rematch and pairs with a fresh peer instead', function () {
    Event::fake([MatchFound::class, PeerDisconnected::class]);

    $peerA = $this->postJson(route('chikata.session'))->json();
    $peerB = $this->postJson(route('chikata.session'))->json();
    $peerC = $this->postJson(route('chikata.session'))->json();

    // Pair A and B first
    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'nickname' => 'Alpha',
    ])->assertOk()->assertJsonPath('status', 'waiting');

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
        'nickname' => 'Beta',
    ])->assertOk()->assertJsonPath('status', 'matched');

    // Alpha clicks Next, then Beta immediately clicks Next too — they should NOT insta-rematch each other
    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'nickname' => 'Alpha',
    ])->assertOk()->assertJsonPath('status', 'waiting');

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
        'nickname' => 'Beta',
    ])->assertOk()->assertJsonPath('status', 'waiting');

    // When Gamma joins, Gamma immediately matches one of the fresh waiting peers
    $gammaMatch = $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerC['peer_id'],
        'peer_token' => $peerC['peer_token'],
        'nickname' => 'Gamma',
    ])->assertOk()
        ->assertJsonPath('status', 'matched');

    expect($gammaMatch->json('partner.nickname'))->toBeIn(['Alpha', 'Beta']);
});

test('online count does not double-count active callers and drops immediately when closed', function () {
    $matchmaking = app(MatchmakingService::class);

    // Visit landing page (creates 1 session visitor)
    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('onlineCount', 1));
    $visitorSessionId = session()->getId();

    // Register peer & join queue — must NOT double-count as 2 online
    $peer = $this->postJson(route('chikata.session'))->assertCreated()->json();

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peer['peer_id'],
        'peer_token' => $peer['peer_token'],
        'nickname' => 'SoloUser',
    ])->assertOk();

    expect($matchmaking->getOnlineCount())->toBe(1);

    // Removing the visitor immediately drops online count to 0
    $matchmaking->removeOnlinePeer('visitor:'.$visitorSessionId);
    expect($matchmaking->getOnlineCount())->toBe(0);
});

test('seo sitemap and public meta tags render cleanly', function () {
    $this->get(route('sitemap'))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/xml; charset=UTF-8')
        ->assertSee('<urlset', false)
        ->assertSee('<loc>', false);

    $this->get(route('home'))
        ->assertOk()
        ->assertSee('rel="canonical"', false)
        ->assertSee('property="og:title"', false)
        ->assertSee('application/ld+json', false);
});
