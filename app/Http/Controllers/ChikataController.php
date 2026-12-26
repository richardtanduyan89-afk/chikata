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
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ChikataController extends Controller
{
    public function __construct(public MatchmakingService $matchmaking) {}

    public function index(Request $request): Response
    {
        $sessionId = $request->session()->getId();
        if ($sessionId !== '') {
            $this->matchmaking->touchOnlinePeer('visitor:'.$sessionId);
        }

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
            'onlineCount' => $this->matchmaking->getOnlineCount(),
            'topGame' => $this->matchmaking->getTopGame(),
            'broadcastConfig' => $broadcastConfig,
        ]);
    }

    public function sitemap(): HttpResponse
    {
        $homeUrl = htmlspecialchars(rtrim(url('/'), '/').'/', ENT_XML1, 'UTF-8');
        $lastmod = now()->toDateString();

        $xml = <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <url>
        <loc>{$homeUrl}</loc>
        <lastmod>{$lastmod}</lastmod>
        <changefreq>daily</changefreq>
        <priority>1.0</priority>
    </url>
</urlset>
XML;

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    public function register(Request $request): JsonResponse
    {
        return response()->json(
            $this->matchmaking->registerPeer((string) $request->ip()),
            201,
        );
    }

    public function iceServers(): JsonResponse
    {
        $servers = Cache::remember('chikata:ice_servers', 300, function (): array {
            $iceServers = [
                ['urls' => 'stun:stun.l.google.com:19302'],
                ['urls' => 'stun:stun1.l.google.com:19302'],
                ['urls' => 'stun:stun.cloudflare.com:3478'],
            ];

            $meteredDomain = trim((string) config('chikata.metered_domain', ''));
            $meteredApiKey = trim((string) config('chikata.metered_api_key', ''));

            if ($meteredDomain !== '' && $meteredApiKey !== '') {
                try {
                    $host = preg_replace('#^https?://#', '', rtrim($meteredDomain, '/')) ?? $meteredDomain;
                    $response = Http::timeout(4)->get("https://{$host}/api/v1/turn/credentials", [
                        'apiKey' => $meteredApiKey,
                    ]);

                    if ($response->successful()) {
                        $fetched = $response->json();
                        if (is_array($fetched) && $fetched !== []) {
                            // Keep 1 fast Google STUN + all Metered TURN/TURNS relays (UDP, TCP, TLS 443)
                            // Skipping duplicate Metered STUN ensures turns:443?transport=tcp is never sliced off!
                            $turnRelays = array_values(array_filter(
                                $fetched,
                                static function (mixed $entry): bool {
                                    if (! is_array($entry) || ! isset($entry['urls'])) {
                                        return false;
                                    }
                                    $urls = is_array($entry['urls']) ? implode(',', $entry['urls']) : (string) $entry['urls'];

                                    return str_contains(strtolower($urls), 'turn:') || str_contains(strtolower($urls), 'turns:');
                                },
                            ));

                            $merged = array_merge(
                                [['urls' => 'stun:stun.l.google.com:19302']],
                                $turnRelays !== [] ? $turnRelays : $fetched,
                            );

                            return array_values(array_slice($merged, 0, 5));
                        }
                    }
                } catch (\Throwable) {
                    // Fall back to static servers below
                }
            }

            $turnUrl = trim((string) config('chikata.turn_url', ''));
            if ($turnUrl !== '') {
                $urls = array_values(array_filter(array_map('trim', explode(',', $turnUrl))));
                if ($urls !== []) {
                    $entry = ['urls' => count($urls) === 1 ? $urls[0] : $urls];
                    $turnUser = (string) config('chikata.turn_username', '');
                    $turnPass = (string) config('chikata.turn_credential', '');

                    if ($turnUser !== '') {
                        $entry['username'] = $turnUser;
                    }
                    if ($turnPass !== '') {
                        $entry['credential'] = $turnPass;
                    }

                    $iceServers[] = $entry;
                }
            }

            return $iceServers;
        });

        return response()->json([
            'iceServers' => $servers,
            'relayOnly' => (bool) config('chikata.relay_only', false),
        ]);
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

        if ($reason === 'closed') {
            $sessionId = $request->session()->getId();
            if ($sessionId !== '') {
                $this->matchmaking->removeOnlinePeer('visitor:'.$sessionId);
            }
        }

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

        $type = $request->string('type')->toString();
        $payload = $request->sanitizedPayload();

        // Pusher enforces a 10 KB event payload limit. Broadcast smaller SDPs inline
        // for zero extra HTTP round-trips, and cache larger SDPs (> 7.5 KB) with a signal_id.
        if (
            in_array($type, ['offer', 'answer'], true)
            && is_array($payload)
            && is_string($payload['sdp'] ?? null)
            && strlen($payload['sdp']) > 7500
        ) {
            $signalId = (string) Str::uuid();
            Cache::put("chikata:sdp:{$roomId}:{$signalId}", $payload, 120);
            $payload = ['signal_id' => $signalId];
        }

        broadcast(new WebRtcSignal(
            roomId: $roomId,
            senderId: $peerId,
            type: $type,
            payload: $payload,
        ));

        return response()->json(['status' => 'sent']);
    }

    public function fetchSignal(Request $request, string $roomId, string $signalId): JsonResponse
    {
        $peerId = (string) $request->header('X-Peer-Id', '');
        $peerToken = (string) $request->header('X-Peer-Token', '');

        if (
            $peerId === ''
            || $peerToken === ''
            || $this->matchmaking->authorizePeer($peerId, $peerToken) === null
        ) {
            return response()->json(['message' => 'Invalid peer session.'], 403);
        }

        if (! $this->matchmaking->isPeerInRoom($peerId, $roomId)) {
            return response()->json(['message' => 'You are not a participant in this room.'], 403);
        }

        $payload = Cache::get("chikata:sdp:{$roomId}:{$signalId}");

        if (! is_array($payload)) {
            return response()->json(['message' => 'Signal expired or not found.'], 404);
        }

        return response()->json($payload);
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

        $this->matchmaking->touchOnlinePeer($peerId);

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

    public function trackGame(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'peer_id' => ['required', 'uuid'],
            'peer_token' => ['required', 'string', 'size:40'],
            'room_id' => ['required', 'uuid'],
            'game' => ['required', 'string', 'in:rps,ttt,tod,chess,henyo,c4,wyr,mem,flag'],
        ]);

        if ($this->matchmaking->authorizePeer($validated['peer_id'], $validated['peer_token']) === null) {
            return response()->json(['message' => 'Invalid peer session.'], 403);
        }

        if (! $this->matchmaking->isPeerInRoom($validated['peer_id'], $validated['room_id'])) {
            return response()->json(['message' => 'You are not a participant in this room.'], 403);
        }

        $this->matchmaking->recordGamePlay($validated['game']);

        return response()->json(['recorded' => true]);
    }

    public function translate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'text' => ['required', 'string', 'min:1', 'max:400'],
            'target' => ['nullable', 'string', 'in:en,tl'],
        ]);

        $text = trim($validated['text']);
        $target = $validated['target'] ?? 'en';
        $cacheKey = 'chikata:translate:v2:'.$target.':'.hash('sha256', $text);

        $cached = Cache::get($cacheKey);
        if (is_string($cached) && $cached !== '') {
            return response()->json([
                'translated' => $cached,
                'target' => $target,
            ]);
        }

        $translated = $this->fetchGoogleTranslation($text, $target)
            ?? $this->fetchMyMemoryTranslation($text, $target);

        if ($translated !== null && $translated !== '') {
            Cache::put($cacheKey, $translated, 86400 * 30);

            return response()->json([
                'translated' => $translated,
                'target' => $target,
            ]);
        }

        return response()->json([
            'translated' => $text,
            'target' => $target,
            'fallback' => true,
        ]);
    }

    private function fetchGoogleTranslation(string $text, string $target): ?string
    {
        try {
            $response = Http::timeout(5)
                ->withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
                ])
                ->get('https://translate.googleapis.com/translate_a/single', [
                    'client' => 'gtx',
                    'sl' => 'auto',
                    'tl' => $target,
                    'dt' => 't',
                    'q' => $text,
                ]);

            if ($response->successful()) {
                $json = $response->json();
                if (is_array($json) && is_array($json[0] ?? null)) {
                    $parts = [];
                    foreach ($json[0] as $segment) {
                        if (is_array($segment) && is_string($segment[0] ?? null)) {
                            $parts[] = $segment[0];
                        }
                    }
                    $joined = trim(implode('', $parts));
                    if ($joined !== '') {
                        return $joined;
                    }
                }
            }
        } catch (\Throwable) {
            // Fall through to MyMemory fallback
        }

        return null;
    }

    private function fetchMyMemoryTranslation(string $text, string $target): ?string
    {
        $sources = $target === 'en' ? ['ceb', 'tl'] : ['ceb', 'en'];

        foreach ($sources as $source) {
            try {
                $response = Http::timeout(5)->get('https://api.mymemory.translated.net/get', [
                    'q' => $text,
                    'langpair' => "{$source}|{$target}",
                ]);

                if ($response->successful()) {
                    $translated = $response->json('responseData.translatedText');
                    if (is_string($translated)) {
                        $cleaned = trim(html_entity_decode($translated, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
                        if (
                            $cleaned !== ''
                            && ! str_contains(strtoupper($cleaned), 'MYMEMORY WARNING')
                            && mb_strtolower($cleaned) !== mb_strtolower($text)
                        ) {
                            return $cleaned;
                        }
                    }
                }
            } catch (\Throwable) {
                // Try next source pair
            }
        }

        return null;
    }
}
