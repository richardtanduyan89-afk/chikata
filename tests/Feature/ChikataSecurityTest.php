<?php

use App\Events\ChatMessageSent;
use App\Events\MatchFound;
use App\Events\PeerDisconnected;
use App\Events\WebRtcSignal;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;

beforeEach(function () {
    Cache::flush();
});

test('web responses include strict security headers', function () {
    $response = $this->get(route('home'));

    $response->assertOk()
        ->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
        ->assertHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');

    expect((string) $response->headers->get('Content-Security-Policy'))
        ->toContain("default-src 'self'")
        ->toContain("frame-ancestors 'none'")
        ->toContain("object-src 'none'");
});

test('html and script tags are stripped from nicknames, interests, and chat messages', function () {
    Event::fake([MatchFound::class, ChatMessageSent::class]);

    $peerA = $this->postJson(route('chikata.session'))->json();
    $peerB = $this->postJson(route('chikata.session'))->json();

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'nickname' => '<script>alert(1)</script>Juan',
        'interests' => ['<b>OPM</b>'],
    ])->assertOk();

    $joinB = $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peerB['peer_id'],
        'peer_token' => $peerB['peer_token'],
        'nickname' => 'Maria',
    ])->assertOk();

    expect($joinB->json('partner.nickname'))->toBe('alert(1)Juan');
    expect($joinB->json('partner.interests'))->toBe(['opm']);

    $roomId = $joinB->json('room_id');

    // Script-only tags that strip down to empty should fail validation
    $this->postJson(route('chikata.message'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'room_id' => $roomId,
        'message' => '<img src=x onerror=alert(1)>',
    ])->assertUnprocessable();

    // Mixed text strips HTML tags cleanly
    $this->postJson(route('chikata.message'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'room_id' => $roomId,
        'message' => '<b>Hello</b> world',
    ])->assertOk();

    Event::assertDispatched(ChatMessageSent::class, fn (ChatMessageSent $e): bool => $e->message === 'Hello world');
});

test('malformed webrtc signaling payloads are rejected and extra fields are stripped', function () {
    Event::fake([MatchFound::class, WebRtcSignal::class]);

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

    // Invalid SDP (does not start with v=0)
    $this->postJson(route('chikata.signal'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'room_id' => $roomId,
        'type' => 'offer',
        'payload' => ['type' => 'offer', 'sdp' => 'not-a-valid-sdp-payload'],
    ])->assertUnprocessable();

    // Valid small SDP with injected extra key -> broadcast inline with malicious key stripped
    $this->postJson(route('chikata.signal'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'room_id' => $roomId,
        'type' => 'offer',
        'payload' => [
            'type' => 'offer',
            'sdp' => "v=0\r\no=- 12345 2 IN IP4 127.0.0.1",
            'malicious' => 'should-be-stripped',
        ],
    ])->assertOk();

    Event::assertDispatched(WebRtcSignal::class, function (WebRtcSignal $event): bool {
        return $event->type === 'offer'
            && is_array($event->payload)
            && ! array_key_exists('malicious', $event->payload)
            && ($event->payload['sdp'] ?? null) === "v=0\r\no=- 12345 2 IN IP4 127.0.0.1\r\n";
    });

    // Oversized SDP (> 7.5 KB) -> cached server-side and fetched via signal_id
    $largeSdp = "v=0\r\no=- 12345 2 IN IP4 127.0.0.1\r\n".str_repeat("a=extmap:1 urn:ietf:params:rtp-hdrext:ssrc-audio-level\r\n", 160);

    $this->postJson(route('chikata.signal'), [
        'peer_id' => $peerA['peer_id'],
        'peer_token' => $peerA['peer_token'],
        'room_id' => $roomId,
        'type' => 'offer',
        'payload' => [
            'type' => 'offer',
            'sdp' => $largeSdp,
            'malicious' => 'should-be-stripped',
        ],
    ])->assertOk();

    $signalId = null;

    Event::assertDispatched(WebRtcSignal::class, function (WebRtcSignal $event) use (&$signalId): bool {
        if ($event->type === 'offer' && is_array($event->payload) && is_string($event->payload['signal_id'] ?? null)) {
            $signalId = $event->payload['signal_id'];

            return ! array_key_exists('malicious', $event->payload);
        }

        return false;
    });

    // Partner fetches the cached sanitized SDP (malicious key stripped)
    $fetched = $this->withHeaders([
        'X-Peer-Id' => $peerB['peer_id'],
        'X-Peer-Token' => $peerB['peer_token'],
    ])->getJson(route('chikata.signal.show', ['roomId' => $roomId, 'signalId' => $signalId]))
        ->assertOk()
        ->json();

    expect($fetched)->toHaveKeys(['type', 'sdp'])
        ->not->toHaveKey('malicious');
    expect($fetched['sdp'])->toStartWith("v=0\r\no=- 12345 2 IN IP4 127.0.0.1\r\n");
});

test('queue join endpoint enforces rate limiting', function () {
    $peer = $this->postJson(route('chikata.session'))->json();

    for ($i = 0; $i < 10; $i++) {
        $this->postJson(route('chikata.queue.join'), [
            'peer_id' => $peer['peer_id'],
            'peer_token' => $peer['peer_token'],
            'nickname' => 'Flooder',
        ])->assertOk();
    }

    $this->postJson(route('chikata.queue.join'), [
        'peer_id' => $peer['peer_id'],
        'peer_token' => $peer['peer_token'],
        'nickname' => 'Flooder',
    ])->assertTooManyRequests();
});

test('reporting a user for inappropriate behavior terminates the room and bans the offending ip after two unique reports', function () {
    Event::fake([MatchFound::class, PeerDisconnected::class]);

    $offenderIp = '203.0.113.55';
    $offender = $this->withServerVariables(['REMOTE_ADDR' => $offenderIp])
        ->postJson(route('chikata.session'))
        ->assertCreated()
        ->json();

    foreach (['198.51.100.1', '198.51.100.2'] as $index => $reporterIp) {
        $reporter = $this->withServerVariables(['REMOTE_ADDR' => $reporterIp])
            ->postJson(route('chikata.session'))
            ->assertCreated()
            ->json();

        $this->withServerVariables(['REMOTE_ADDR' => $offenderIp])
            ->postJson(route('chikata.queue.join'), [
                'peer_id' => $offender['peer_id'],
                'peer_token' => $offender['peer_token'],
                'nickname' => 'Offender',
            ])->assertOk();

        $roomId = $this->withServerVariables(['REMOTE_ADDR' => $reporterIp])
            ->postJson(route('chikata.queue.join'), [
                'peer_id' => $reporter['peer_id'],
                'peer_token' => $reporter['peer_token'],
                'nickname' => 'Reporter',
            ])->assertOk()->json('room_id');

        $reportResponse = $this->withServerVariables(['REMOTE_ADDR' => $reporterIp])
            ->postJson(route('chikata.report'), [
                'peer_id' => $reporter['peer_id'],
                'peer_token' => $reporter['peer_token'],
                'room_id' => $roomId,
                'reason' => 'inappropriate',
            ])->assertOk();

        expect($reportResponse->json('reported'))->toBeTrue();
        expect($reportResponse->json('banned'))->toBe($index === 1);
    }

    Event::assertDispatched(PeerDisconnected::class, fn (PeerDisconnected $e): bool => $e->reason === 'reported');

    // Offender IP is now banned for 24h from creating new sessions
    $this->withServerVariables(['REMOTE_ADDR' => $offenderIp])
        ->postJson(route('chikata.session'))
        ->assertForbidden();
});
