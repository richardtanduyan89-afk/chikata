<?php

namespace App\Services;

use App\Events\MatchFound;
use App\Events\PeerDisconnected;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * @phpstan-type MatchPayload array{
 *     room_id: string,
 *     initiator: bool,
 *     partner: array{nickname: string, interests: list<string>},
 *     shared_interests: list<string>
 * }
 * @phpstan-type PeerRecord array{
 *     peer_id: string,
 *     peer_token: string,
 *     ip_hash: string,
 *     nickname: string,
 *     interests: list<string>,
 *     room_id: ?string,
 *     match_payload: ?MatchPayload,
 *     recent_partners: array<string, int>,
 *     blocked_peers: list<string>,
 *     updated_at: int
 * }
 * @phpstan-type QueueEntry array{
 *     peer_id: string,
 *     nickname: string,
 *     gender: string,
 *     prefer: string,
 *     interests: list<string>,
 *     queued_at: int
 * }
 * @phpstan-type RoomRecord array{
 *     room_id: string,
 *     peers: list<string>,
 *     created_at: int
 * }
 */
class MatchmakingService
{
    private const string QUEUE_KEY = 'chikata:queue';

    private const string QUEUE_LOCK_KEY = 'chikata:queue:lock';

    private const string WAITING_COUNT_KEY = 'chikata:waiting_count';

    private const string ONLINE_PEERS_KEY = 'chikata:online_peers';

    private const string ONLINE_COUNT_KEY = 'chikata:online_count';

    private const string ADMIN_BANS_KEY = 'chikata:admin:bans';

    private const string ADMIN_REPORTS_KEY = 'chikata:admin:reports';

    private const string ADMIN_GAME_STATS_KEY = 'chikata:admin:game_stats';

    /** @var array<string, string> */
    private const array GAME_LABELS = [
        'flag' => 'Red or Green Flag',
        'rps' => 'Bato-Pik',
        'tod' => 'Truth or Dare',
        'henyo' => 'Pinoy Henyo',
        'tot' => 'This or That',
        'wyr' => 'Would You Rather',
        'ttt' => 'Tic-Tac-Toe',
        'c4' => 'Connect 4',
        'chess' => 'Chess',
        'mem' => 'Memory Flip',
    ];

    private const int WAITING_COUNT_TTL_SECONDS = 3;

    private const int ONLINE_COUNT_TTL_SECONDS = 3;

    private const int ONLINE_TTL_SECONDS = 22;

    private const int ONLINE_TOUCH_THROTTLE_SECONDS = 5;

    private const int FAIR_RANDOM_WINDOW = 4;

    private const int PEER_TTL_SECONDS = 7200;

    private const int ROOM_TTL_SECONDS = 7200;

    private const int STALE_QUEUE_SECONDS = 12;

    private const int RECENT_PARTNER_COOLDOWN_SECONDS = 90;

    private const int REPEAT_REMATCH_HOLD_SECONDS = 18;

    private const int REPORT_BAN_THRESHOLD = 3;

    private const int INAPPROPRIATE_BAN_THRESHOLD = 2;

    private const int REPORT_WINDOW_SECONDS = 3600;

    private const int IP_BAN_TTL_SECONDS = 3600;

    private const int INAPPROPRIATE_BAN_TTL_SECONDS = 86400;

    /**
     * Issue a new anonymous peer session (peer_id + secret peer_token) without requiring login.
     *
     * @return array{peer_id: string, peer_token: string}
     */
    public function registerPeer(string $ipAddress = ''): array
    {
        $peerId = (string) Str::uuid();
        $peerToken = Str::random(40);

        $record = [
            'peer_id' => $peerId,
            'peer_token' => $peerToken,
            'ip_hash' => $this->hashIp($ipAddress),
            'nickname' => 'Ka-Chika',
            'interests' => [],
            'room_id' => null,
            'match_payload' => null,
            'recent_partners' => [],
            'blocked_peers' => [],
            'updated_at' => now()->getTimestamp(),
        ];

        Cache::put($this->peerKey($peerId), $record, self::PEER_TTL_SECONDS);

        return [
            'peer_id' => $peerId,
            'peer_token' => $peerToken,
        ];
    }

    /**
     * Check whether the given IP address currently has a temporary abuse ban.
     */
    public function isIpBanned(string $ipAddress): bool
    {
        if ($ipAddress === '') {
            return false;
        }

        return Cache::has($this->banKey($this->hashIp($ipAddress)));
    }

    /**
     * Log an abuse report against the room partner, terminate the room, and ban repeat offenders.
     *
     * @return array{reported: bool, banned: bool}
     */
    public function reportPartner(string $reporterPeerId, string $roomId, string $reason): array
    {
        $result = Cache::lock(self::QUEUE_LOCK_KEY, 5)->block(5, function () use ($reporterPeerId, $roomId, $reason): array {
            $room = $this->getRoom($roomId);

            if ($room === null || ! in_array($reporterPeerId, $room['peers'], true)) {
                return ['reported' => false, 'banned' => false, 'terminated' => false];
            }

            $offenderPeerId = null;
            foreach ($room['peers'] as $memberId) {
                if ($memberId !== $reporterPeerId) {
                    $offenderPeerId = $memberId;
                    break;
                }
            }

            $banned = false;

            if ($offenderPeerId !== null) {
                // Permanently block this offender from re-matching with the reporter during this session
                $reporter = $this->getPeer($reporterPeerId);
                if ($reporter !== null) {
                    $blocked = $reporter['blocked_peers'];
                    if (! in_array($offenderPeerId, $blocked, true)) {
                        $blocked[] = $offenderPeerId;
                        $reporter['blocked_peers'] = array_slice($blocked, -25);
                        Cache::put($this->peerKey($reporterPeerId), $reporter, self::PEER_TTL_SECONDS);
                    }
                }

                $offender = $this->getPeer($offenderPeerId);
                $offenderIpHash = $offender['ip_hash'] ?? '';
                $offenderNickname = $offender['nickname'] ?? 'Stranger';
                $reporterNickname = $reporter['nickname'] ?? 'User';

                Log::warning('Chikata user reported', [
                    'room_id' => $roomId,
                    'reporter_peer_id' => $reporterPeerId,
                    'offender_peer_id' => $offenderPeerId,
                    'offender_ip_hash' => $offenderIpHash,
                    'reason' => $reason,
                ]);

                if ($offenderIpHash !== '') {
                    $reportKey = $this->reportKey($offenderIpHash);
                    $reporters = Cache::get($reportKey, []);
                    $reporterList = is_array($reporters)
                        ? array_values(array_filter($reporters, 'is_string'))
                        : [];

                    if (! in_array($reporterPeerId, $reporterList, true)) {
                        $reporterList[] = $reporterPeerId;
                        Cache::put($reportKey, $reporterList, self::REPORT_WINDOW_SECONDS);
                    }

                    $threshold = $reason === 'inappropriate'
                        ? self::INAPPROPRIATE_BAN_THRESHOLD
                        : self::REPORT_BAN_THRESHOLD;

                    if (count($reporterList) >= $threshold) {
                        $banTtl = $reason === 'inappropriate'
                            ? self::INAPPROPRIATE_BAN_TTL_SECONDS
                            : self::IP_BAN_TTL_SECONDS;
                        $this->recordActiveBan(
                            ipHash: $offenderIpHash,
                            nickname: $offenderNickname,
                            reason: $reason,
                            ttlSeconds: $banTtl,
                        );
                        Cache::forget($this->peerKey($offenderPeerId));
                        $banned = true;
                    }

                    $this->recordAdminReport([
                        'id' => (string) Str::uuid(),
                        'offender_nickname' => $offenderNickname,
                        'reporter_nickname' => $reporterNickname,
                        'offender_ip_hash' => $offenderIpHash,
                        'reason' => $reason,
                        'auto_banned' => $banned,
                        'reported_at' => now()->getTimestamp(),
                    ]);
                }

                $queue = $this->pruneQueue($this->getQueue(), $offenderPeerId);
                Cache::put(self::QUEUE_KEY, $queue, self::PEER_TTL_SECONDS);
            }

            $this->clearRoomUnlocked($roomId);

            return ['reported' => true, 'banned' => $banned, 'terminated' => true];
        });

        if ($result['terminated']) {
            broadcast(new PeerDisconnected(
                roomId: $roomId,
                peerId: $reporterPeerId,
                reason: 'reported',
            ));
        }

        return [
            'reported' => $result['reported'],
            'banned' => $result['banned'],
        ];
    }

    /**
     * Retrieve a cached peer record if the supplied token is valid.
     *
     * @return PeerRecord|null
     */
    public function authorizePeer(string $peerId, string $peerToken): ?array
    {
        $record = $this->getPeer($peerId);

        if ($record === null) {
            return null;
        }

        if (! hash_equals($record['peer_token'], $peerToken)) {
            return null;
        }

        return $record;
    }

    /**
     * Determine whether the given peer is currently an active participant in the specified room.
     */
    public function isPeerInRoom(string $peerId, string $roomId): bool
    {
        $room = $this->getRoom($roomId);

        if ($room === null) {
            return false;
        }

        return in_array($peerId, $room['peers'], true);
    }

    /**
     * Enqueue a peer or immediately pair them with an available waiting peer.
     *
     * @param  list<string>  $interests
     * @return array{
     *     status: 'waiting'|'matched',
     *     room_id?: string,
     *     initiator?: bool,
     *     partner?: array{nickname: string, interests: list<string>},
     *     shared_interests?: list<string>
     * }
     */
    public function enqueueOrMatch(
        string $peerId,
        ?string $nickname,
        array $interests,
        string $gender = 'other',
        string $prefer = 'any',
    ): array {
        $cleanNickname = $this->normalizeNickname($nickname);
        $cleanInterests = $this->normalizeInterests($interests);
        $cleanGender = in_array($gender, ['boy', 'girl', 'other'], true) ? $gender : 'other';
        $cleanPrefer = in_array($prefer, ['any', 'boy', 'girl'], true) ? $prefer : 'any';

        /** @var array{
         *     status: 'waiting'|'matched',
         *     room_id?: string,
         *     initiator?: bool,
         *     partner?: array{nickname: string, interests: list<string>},
         *     shared_interests?: list<string>,
         *     notify_waiting?: array{
         *         recipient_peer_id: string,
         *         room_id: string,
         *         partner: array{nickname: string, interests: list<string>},
         *         shared_interests: list<string>
         *     }
         * } $result */
        $result = Cache::lock(self::QUEUE_LOCK_KEY, 5)->block(5, function () use ($peerId, $cleanNickname, $cleanInterests, $cleanGender, $cleanPrefer): array {
            $peer = $this->getPeer($peerId);

            if ($peer !== null) {
                if ($peer['room_id'] !== null) {
                    $this->teardownRoomUnlocked($peer['room_id'], $peerId, 'skipped');
                }

                $peer['nickname'] = $cleanNickname;
                $peer['interests'] = $cleanInterests;
                $peer['room_id'] = null;
                $peer['match_payload'] = null;
                $peer['updated_at'] = now()->getTimestamp();
                Cache::put($this->peerKey($peerId), $peer, self::PEER_TTL_SECONDS);
            }

            $queue = $this->pruneQueue($this->getQueue(), $peerId);

            $matchIndex = $this->findBestMatchIndex($queue, $peerId, $cleanInterests, $cleanGender, $cleanPrefer);

            if ($matchIndex === null) {
                $queue[] = [
                    'peer_id' => $peerId,
                    'nickname' => $cleanNickname,
                    'gender' => $cleanGender,
                    'prefer' => $cleanPrefer,
                    'interests' => $cleanInterests,
                    'queued_at' => now()->getTimestamp(),
                ];

                Cache::put(self::QUEUE_KEY, $queue, self::PEER_TTL_SECONDS);
                Cache::put(self::WAITING_COUNT_KEY, count($queue), self::WAITING_COUNT_TTL_SECONDS);

                return [
                    'status' => 'waiting',
                ];
            }

            $waitingPeer = $queue[$matchIndex];
            unset($queue[$matchIndex]);
            $remainingQueue = array_values($queue);
            Cache::put(self::QUEUE_KEY, $remainingQueue, self::PEER_TTL_SECONDS);
            Cache::put(self::WAITING_COUNT_KEY, count($remainingQueue), self::WAITING_COUNT_TTL_SECONDS);

            return $this->pairPeersUnlocked(
                joiningPeerId: $peerId,
                joiningNickname: $cleanNickname,
                joiningInterests: $cleanInterests,
                waitingPeer: $waitingPeer,
            );
        });

        if (isset($result['notify_waiting'])) {
            $notification = $result['notify_waiting'];
            unset($result['notify_waiting']);

            broadcast(new MatchFound(
                recipientPeerId: $notification['recipient_peer_id'],
                roomId: $notification['room_id'],
                initiator: true,
                partner: $notification['partner'],
                sharedInterests: $notification['shared_interests'],
            ));
        }

        return $result;
    }

    /**
     * Keep a waiting peer alive in the queue (preventing ghost matches) and return
     * any active match immediately in case a WebSocket notification was missed.
     *
     * @return array{
     *     status: 'waiting'|'matched'|'idle',
     *     room_id?: string,
     *     initiator?: bool,
     *     partner?: array{nickname: string, interests: list<string>},
     *     shared_interests?: list<string>
     * }
     */
    public function heartbeat(string $peerId): array
    {
        /** @var array{
         *     status: 'waiting'|'matched'|'idle',
         *     room_id?: string,
         *     initiator?: bool,
         *     partner?: array{nickname: string, interests: list<string>},
         *     shared_interests?: list<string>,
         *     notify_waiting?: array{
         *         recipient_peer_id: string,
         *         room_id: string,
         *         partner: array{nickname: string, interests: list<string>},
         *         shared_interests: list<string>
         *     }
         * } $result */
        $result = Cache::lock(self::QUEUE_LOCK_KEY, 5)->block(5, function () use ($peerId): array {
            $peer = $this->getPeer($peerId);

            if ($peer === null) {
                return ['status' => 'idle'];
            }

            if ($peer['room_id'] !== null && $peer['match_payload'] !== null && $this->isPeerInRoom($peerId, $peer['room_id'])) {
                return [
                    'status' => 'matched',
                    ...$peer['match_payload'],
                ];
            }

            $queue = $this->pruneQueue($this->getQueue());
            $myIndex = null;

            foreach ($queue as $index => $entry) {
                if ($entry['peer_id'] === $peerId) {
                    $queue[$index]['queued_at'] = now()->getTimestamp();
                    $myIndex = $index;
                    break;
                }
            }

            if ($myIndex !== null) {
                $myEntry = $queue[$myIndex];
                $others = $queue;
                unset($others[$myIndex]);
                $others = array_values($others);

                $matchIndex = $this->findBestMatchIndex(
                    $others,
                    $peerId,
                    $myEntry['interests'],
                    $myEntry['gender'],
                    $myEntry['prefer'],
                );

                if ($matchIndex !== null) {
                    $waitingPeer = $others[$matchIndex];
                    unset($others[$matchIndex]);
                    $remainingQueue = array_values($others);
                    Cache::put(self::QUEUE_KEY, $remainingQueue, self::PEER_TTL_SECONDS);
                    Cache::put(self::WAITING_COUNT_KEY, count($remainingQueue), self::WAITING_COUNT_TTL_SECONDS);

                    return $this->pairPeersUnlocked(
                        joiningPeerId: $peerId,
                        joiningNickname: $myEntry['nickname'],
                        joiningInterests: $myEntry['interests'],
                        waitingPeer: $waitingPeer,
                    );
                }

                Cache::put(self::QUEUE_KEY, $queue, self::PEER_TTL_SECONDS);
                Cache::put(self::WAITING_COUNT_KEY, count($queue), self::WAITING_COUNT_TTL_SECONDS);

                return ['status' => 'waiting'];
            }

            return ['status' => 'idle'];
        });

        if (isset($result['notify_waiting'])) {
            $notification = $result['notify_waiting'];
            unset($result['notify_waiting']);

            broadcast(new MatchFound(
                recipientPeerId: $notification['recipient_peer_id'],
                roomId: $notification['room_id'],
                initiator: true,
                partner: $notification['partner'],
                sharedInterests: $notification['shared_interests'],
            ));
        }

        return $result;
    }

    /**
     * Remove a peer from the waiting queue and/or disconnect them from their active room.
     */
    public function leave(string $peerId, ?string $roomId = null, string $reason = 'left'): void
    {
        $disconnectedRoomId = Cache::lock(self::QUEUE_LOCK_KEY, 5)->block(5, function () use ($peerId, $roomId): ?string {
            $queue = $this->pruneQueue($this->getQueue(), $peerId);
            Cache::put(self::QUEUE_KEY, $queue, self::PEER_TTL_SECONDS);
            Cache::put(self::WAITING_COUNT_KEY, count($queue), self::WAITING_COUNT_TTL_SECONDS);

            $peer = $this->getPeer($peerId);
            $activeRoomId = $roomId ?? ($peer['room_id'] ?? null);

            if ($activeRoomId !== null && $this->isPeerInRoom($peerId, $activeRoomId)) {
                $this->clearRoomUnlocked($activeRoomId);

                return $activeRoomId;
            }

            if ($peer !== null && $peer['room_id'] !== null) {
                $peer['room_id'] = null;
                Cache::put($this->peerKey($peerId), $peer, self::PEER_TTL_SECONDS);
            }

            return null;
        });

        if ($disconnectedRoomId !== null) {
            broadcast(new PeerDisconnected(
                roomId: $disconnectedRoomId,
                peerId: $peerId,
                reason: $reason,
            ));
        }
    }

    /**
     * Return the current number of waiting peers in the queue (cached for 3000ms).
     */
    public function getWaitingCount(): int
    {
        $cached = Cache::get(self::WAITING_COUNT_KEY);

        if (is_int($cached)) {
            return $cached;
        }

        $count = count($this->pruneQueue($this->getQueue()));
        Cache::put(self::WAITING_COUNT_KEY, $count, self::WAITING_COUNT_TTL_SECONDS);

        return $count;
    }

    /**
     * Return the current number of active online peers (in queue or in calls).
     * Cached briefly to keep high-concurrency polling fast on limited CPU.
     */
    public function getOnlineCount(): int
    {
        $cached = Cache::get(self::ONLINE_COUNT_KEY);

        if (is_int($cached)) {
            return $cached;
        }

        $peers = Cache::get(self::ONLINE_PEERS_KEY, []);

        if (! is_array($peers)) {
            return 0;
        }

        $cutoff = now()->getTimestamp() - self::ONLINE_TTL_SECONDS;
        $active = array_filter($peers, fn (mixed $ts): bool => is_int($ts) && $ts >= $cutoff);
        $count = count($active);

        Cache::put(self::ONLINE_COUNT_KEY, $count, self::ONLINE_COUNT_TTL_SECONDS);

        return $count;
    }

    public function touchOnlinePeer(string $peerId): void
    {
        $peers = Cache::get(self::ONLINE_PEERS_KEY, []);
        $map = is_array($peers) ? $peers : [];
        $now = now()->getTimestamp();
        $cutoff = $now - self::ONLINE_TTL_SECONDS;

        $active = [];
        $pruned = false;
        foreach ($map as $id => $ts) {
            if (is_string($id) && is_int($ts) && $ts >= $cutoff) {
                $active[$id] = $ts;
            } else {
                $pruned = true;
            }
        }

        // Throttle redundant cache writes when this visitor was already touched recently
        $lastSeen = $active[$peerId] ?? null;
        if (! $pruned && $lastSeen !== null && ($now - $lastSeen) < self::ONLINE_TOUCH_THROTTLE_SECONDS) {
            return;
        }

        $active[$peerId] = $now;
        Cache::put(self::ONLINE_PEERS_KEY, $active, self::ONLINE_TTL_SECONDS + 10);
        Cache::put(self::ONLINE_COUNT_KEY, count($active), self::ONLINE_COUNT_TTL_SECONDS);
    }

    public function removeOnlinePeer(string $peerId): void
    {
        $peers = Cache::get(self::ONLINE_PEERS_KEY, []);
        if (! is_array($peers)) {
            return;
        }

        $now = now()->getTimestamp();
        $cutoff = $now - self::ONLINE_TTL_SECONDS;
        $active = [];

        foreach ($peers as $id => $ts) {
            if (is_string($id) && $id !== $peerId && is_int($ts) && $ts >= $cutoff) {
                $active[$id] = $ts;
            }
        }

        Cache::put(self::ONLINE_PEERS_KEY, $active, self::ONLINE_TTL_SECONDS + 10);
        Cache::put(self::ONLINE_COUNT_KEY, count($active), self::ONLINE_COUNT_TTL_SECONDS);
    }

    /**
     * @return PeerRecord|null
     */
    public function getPeer(string $peerId): ?array
    {
        $record = Cache::get($this->peerKey($peerId));

        if (! is_array($record)) {
            return null;
        }

        if (
            ! is_string($record['peer_id'] ?? null)
            || ! is_string($record['peer_token'] ?? null)
            || ! is_string($record['nickname'] ?? null)
            || ! is_array($record['interests'] ?? null)
            || ! is_int($record['updated_at'] ?? null)
        ) {
            return null;
        }

        $roomId = $record['room_id'] ?? null;
        $matchPayload = $this->parseMatchPayload($record['match_payload'] ?? null);
        $recentPartners = $this->parseRecentPartners($record['recent_partners'] ?? null);
        $blockedPeers = is_array($record['blocked_peers'] ?? null)
            ? array_values(array_filter($record['blocked_peers'], 'is_string'))
            : [];

        return [
            'peer_id' => $record['peer_id'],
            'peer_token' => $record['peer_token'],
            'ip_hash' => is_string($record['ip_hash'] ?? null) ? $record['ip_hash'] : '',
            'nickname' => $record['nickname'],
            'interests' => array_values(array_filter($record['interests'], 'is_string')),
            'room_id' => is_string($roomId) ? $roomId : null,
            'match_payload' => $matchPayload,
            'recent_partners' => $recentPartners,
            'blocked_peers' => $blockedPeers,
            'updated_at' => $record['updated_at'],
        ];
    }

    /**
     * @return MatchPayload|null
     */
    private function parseMatchPayload(mixed $payload): ?array
    {
        if (! is_array($payload)) {
            return null;
        }

        if (
            ! is_string($payload['room_id'] ?? null)
            || ! is_bool($payload['initiator'] ?? null)
            || ! is_array($payload['partner'] ?? null)
            || ! is_string($payload['partner']['nickname'] ?? null)
            || ! is_array($payload['partner']['interests'] ?? null)
            || ! is_array($payload['shared_interests'] ?? null)
        ) {
            return null;
        }

        return [
            'room_id' => $payload['room_id'],
            'initiator' => $payload['initiator'],
            'partner' => [
                'nickname' => $payload['partner']['nickname'],
                'interests' => array_values(array_filter($payload['partner']['interests'], 'is_string')),
            ],
            'shared_interests' => array_values(array_filter($payload['shared_interests'], 'is_string')),
        ];
    }

    /**
     * @return RoomRecord|null
     */
    private function getRoom(string $roomId): ?array
    {
        $room = Cache::get($this->roomKey($roomId));

        if (! is_array($room)) {
            return null;
        }

        if (
            ! is_string($room['room_id'] ?? null)
            || ! is_array($room['peers'] ?? null)
            || ! is_int($room['created_at'] ?? null)
        ) {
            return null;
        }

        return [
            'room_id' => $room['room_id'],
            'peers' => array_values(array_filter($room['peers'], 'is_string')),
            'created_at' => $room['created_at'],
        ];
    }

    /**
     * @return list<QueueEntry>
     */
    private function getQueue(): array
    {
        $queue = Cache::get(self::QUEUE_KEY, []);

        if (! is_array($queue)) {
            return [];
        }

        $entries = [];

        foreach ($queue as $entry) {
            if (
                is_array($entry)
                && is_string($entry['peer_id'] ?? null)
                && is_string($entry['nickname'] ?? null)
                && is_array($entry['interests'] ?? null)
                && is_int($entry['queued_at'] ?? null)
            ) {
                $entries[] = [
                    'peer_id' => $entry['peer_id'],
                    'nickname' => $entry['nickname'],
                    'gender' => is_string($entry['gender'] ?? null) ? $entry['gender'] : 'other',
                    'prefer' => is_string($entry['prefer'] ?? null) ? $entry['prefer'] : 'any',
                    'interests' => array_values(array_filter($entry['interests'], 'is_string')),
                    'queued_at' => $entry['queued_at'],
                ];
            }
        }

        return $entries;
    }

    /**
     * Drop stale entries and optionally remove a specific peer from the queue.
     * Uses a single batched cache read instead of N+1 queries inside the queue lock.
     *
     * @param  list<QueueEntry>  $queue
     * @return list<QueueEntry>
     */
    private function pruneQueue(array $queue, ?string $excludePeerId = null): array
    {
        if ($queue === []) {
            return [];
        }

        $cutoff = now()->getTimestamp() - self::STALE_QUEUE_SECONDS;
        $alive = [];

        foreach ($queue as $entry) {
            if ($excludePeerId !== null && $entry['peer_id'] === $excludePeerId) {
                continue;
            }

            if ($entry['queued_at'] < $cutoff) {
                continue;
            }

            $alive[] = $entry;
        }

        if ($alive === []) {
            return [];
        }

        $keys = array_map(fn (array $entry): string => $this->peerKey($entry['peer_id']), $alive);
        $records = Cache::many($keys);

        return array_values(array_filter(
            $alive,
            fn (array $entry): bool => is_array($records[$this->peerKey($entry['peer_id'])] ?? null),
        ));
    }

    /**
     * Find a compatible waiting peer (matching gender preferences), avoiding recent partners,
     * using batched cache reads, and picking randomly within a fair longest-waiting window.
     *
     * @param  list<QueueEntry>  $queue
     * @param  list<string>  $interests
     */
    private function findBestMatchIndex(
        array $queue,
        string $joiningPeerId,
        array $interests,
        string $gender,
        string $prefer,
    ): ?int {
        if ($queue === []) {
            return null;
        }

        $now = now()->getTimestamp();

        // Single batched cache fetch for joining peer + all queued candidates (eliminates N+1 inside lock)
        $keys = [$this->peerKey($joiningPeerId)];
        foreach ($queue as $entry) {
            $keys[] = $this->peerKey($entry['peer_id']);
        }
        $records = Cache::many(array_values(array_unique($keys)));

        $joiningRaw = $records[$this->peerKey($joiningPeerId)] ?? null;
        $joiningRecent = is_array($joiningRaw)
            ? $this->parseRecentPartners($joiningRaw['recent_partners'] ?? null)
            : [];
        $joiningBlocked = is_array($joiningRaw) && is_array($joiningRaw['blocked_peers'] ?? null)
            ? array_values(array_filter($joiningRaw['blocked_peers'], 'is_string'))
            : [];

        /** @var list<int> $freshIndices */
        $freshIndices = [];
        /** @var list<int> $freshBestOverlapIndices */
        $freshBestOverlapIndices = [];
        $bestFreshOverlap = 0;

        /** @var list<int> $fallbackRecentIndices */
        $fallbackRecentIndices = [];

        foreach ($queue as $index => $entry) {
            if (! $this->isGenderCompatible($gender, $prefer, $entry['gender'], $entry['prefer'])) {
                continue;
            }

            $candidateRaw = $records[$this->peerKey($entry['peer_id'])] ?? null;
            $candidateBlocked = is_array($candidateRaw) && is_array($candidateRaw['blocked_peers'] ?? null)
                ? array_values(array_filter($candidateRaw['blocked_peers'], 'is_string'))
                : [];

            // Never pair peers if either side previously reported/blocked the other
            if (
                in_array($entry['peer_id'], $joiningBlocked, true)
                || in_array($joiningPeerId, $candidateBlocked, true)
            ) {
                continue;
            }

            $candidateRecent = is_array($candidateRaw)
                ? $this->parseRecentPartners($candidateRaw['recent_partners'] ?? null)
                : [];

            $lastMatchedAt = max(
                $joiningRecent[$entry['peer_id']] ?? 0,
                $candidateRecent[$joiningPeerId] ?? 0,
            );
            $secondsSinceLastMatch = $lastMatchedAt > 0 ? ($now - $lastMatchedAt) : PHP_INT_MAX;

            // Treat as recent partner if matched within the cooldown window
            if ($secondsSinceLastMatch < self::RECENT_PARTNER_COOLDOWN_SECONDS) {
                // Hold off re-matching the exact same partner briefly so other online peers can pair first
                if ($secondsSinceLastMatch >= self::REPEAT_REMATCH_HOLD_SECONDS) {
                    $fallbackRecentIndices[] = $index;
                }

                continue;
            }

            $freshIndices[] = $index;

            if ($interests !== []) {
                $overlap = count(array_intersect($interests, $entry['interests']));

                if ($overlap > $bestFreshOverlap) {
                    $bestFreshOverlap = $overlap;
                    $freshBestOverlapIndices = [$index];
                } elseif ($overlap > 0 && $overlap === $bestFreshOverlap) {
                    $freshBestOverlapIndices[] = $index;
                }
            }
        }

        // Fair random selection: pick randomly within the oldest-waiting window so nobody starves
        if ($freshBestOverlapIndices !== []) {
            $fairWindow = array_slice($freshBestOverlapIndices, 0, self::FAIR_RANDOM_WINDOW);

            return $fairWindow[array_rand($fairWindow)];
        }

        if ($freshIndices !== []) {
            $fairWindow = array_slice($freshIndices, 0, self::FAIR_RANDOM_WINDOW);

            return $fairWindow[array_rand($fairWindow)];
        }

        if ($fallbackRecentIndices !== []) {
            $fairWindow = array_slice($fallbackRecentIndices, 0, self::FAIR_RANDOM_WINDOW);

            return $fairWindow[array_rand($fairWindow)];
        }

        return null;
    }

    /**
     * @param  list<string>  $joiningInterests
     * @param  QueueEntry  $waitingPeer
     * @return array{
     *     status: 'matched',
     *     room_id: string,
     *     initiator: bool,
     *     partner: array{nickname: string, interests: list<string>},
     *     shared_interests: list<string>,
     *     notify_waiting: array{
     *         recipient_peer_id: string,
     *         room_id: string,
     *         partner: array{nickname: string, interests: list<string>},
     *         shared_interests: list<string>
     *     }
     * }
     */
    private function pairPeersUnlocked(
        string $joiningPeerId,
        string $joiningNickname,
        array $joiningInterests,
        array $waitingPeer,
    ): array {
        $roomId = (string) Str::uuid();
        $room = [
            'room_id' => $roomId,
            'peers' => [$waitingPeer['peer_id'], $joiningPeerId],
            'created_at' => now()->getTimestamp(),
        ];

        Cache::put($this->roomKey($roomId), $room, self::ROOM_TTL_SECONDS);

        $sharedInterests = array_values(array_intersect($joiningInterests, $waitingPeer['interests']));

        $joiningPayload = [
            'room_id' => $roomId,
            'initiator' => false,
            'partner' => [
                'nickname' => $waitingPeer['nickname'],
                'interests' => $waitingPeer['interests'],
            ],
            'shared_interests' => $sharedInterests,
        ];

        $waitingPayload = [
            'room_id' => $roomId,
            'initiator' => true,
            'partner' => [
                'nickname' => $joiningNickname,
                'interests' => $joiningInterests,
            ],
            'shared_interests' => $sharedInterests,
        ];

        $this->assignRoomToPeer($waitingPeer['peer_id'], $roomId, $waitingPayload, $joiningPeerId);
        $this->assignRoomToPeer($joiningPeerId, $roomId, $joiningPayload, $waitingPeer['peer_id']);

        return [
            'status' => 'matched',
            ...$joiningPayload,
            'notify_waiting' => [
                'recipient_peer_id' => $waitingPeer['peer_id'],
                'room_id' => $roomId,
                'partner' => $waitingPayload['partner'],
                'shared_interests' => $sharedInterests,
            ],
        ];
    }

    /**
     * @return array<string, int>
     */
    private function parseRecentPartners(mixed $recent): array
    {
        if (! is_array($recent)) {
            return [];
        }

        $cutoff = now()->getTimestamp() - self::RECENT_PARTNER_COOLDOWN_SECONDS;
        $cleaned = [];

        foreach ($recent as $partnerId => $ts) {
            if (is_string($partnerId) && is_int($ts) && $ts >= $cutoff) {
                $cleaned[$partnerId] = $ts;
            }
        }

        return $cleaned;
    }

    private function isGenderCompatible(
        string $genderA,
        string $preferA,
        string $genderB,
        string $preferB,
    ): bool {
        $aAcceptsB = $preferA === 'any' || $preferA === $genderB;
        $bAcceptsA = $preferB === 'any' || $preferB === $genderA;

        return $aAcceptsB && $bAcceptsA;
    }

    /**
     * @param  MatchPayload|null  $matchPayload
     */
    private function assignRoomToPeer(
        string $peerId,
        string $roomId,
        ?array $matchPayload = null,
        ?string $partnerPeerId = null,
    ): void {
        $peer = $this->getPeer($peerId);

        if ($peer === null) {
            return;
        }

        $now = now()->getTimestamp();
        $recent = $this->parseRecentPartners($peer['recent_partners']);

        if ($partnerPeerId !== null) {
            $recent[$partnerPeerId] = $now;
            if (count($recent) > 8) {
                asort($recent);
                $recent = array_slice($recent, -8, null, true);
            }
        }

        $peer['room_id'] = $roomId;
        $peer['match_payload'] = $matchPayload;
        $peer['recent_partners'] = $recent;
        $peer['updated_at'] = $now;
        Cache::put($this->peerKey($peerId), $peer, self::PEER_TTL_SECONDS);
    }

    private function clearRoomUnlocked(string $roomId): void
    {
        $room = $this->getRoom($roomId);

        if ($room !== null) {
            foreach ($room['peers'] as $memberId) {
                $member = $this->getPeer($memberId);

                if ($member !== null && $member['room_id'] === $roomId) {
                    $member['room_id'] = null;
                    $member['match_payload'] = null;
                    Cache::put($this->peerKey($memberId), $member, self::PEER_TTL_SECONDS);
                }
            }
        }

        Cache::forget($this->roomKey($roomId));
    }

    private function teardownRoomUnlocked(string $roomId, string $peerId, string $reason): void
    {
        if (! $this->isPeerInRoom($peerId, $roomId)) {
            return;
        }

        $this->clearRoomUnlocked($roomId);

        broadcast(new PeerDisconnected(
            roomId: $roomId,
            peerId: $peerId,
            reason: $reason,
        ));
    }

    private function normalizeNickname(?string $nickname): string
    {
        $trimmed = trim((string) $nickname);

        return $trimmed !== '' ? Str::limit($trimmed, 30, '') : 'Ka-Chika';
    }

    /**
     * @param  list<string>  $interests
     * @return list<string>
     */
    private function normalizeInterests(array $interests): array
    {
        $normalized = [];

        foreach ($interests as $interest) {
            $tag = Str::lower(trim($interest));

            if ($tag !== '' && ! in_array($tag, $normalized, true)) {
                $normalized[] = Str::limit($tag, 24, '');
            }

            if (count($normalized) >= 8) {
                break;
            }
        }

        return $normalized;
    }

    private function peerKey(string $peerId): string
    {
        return 'chikata:peer:'.$peerId;
    }

    private function roomKey(string $roomId): string
    {
        return 'chikata:room:'.$roomId;
    }

    private function hashIp(string $ipAddress): string
    {
        return $ipAddress !== '' ? hash('sha256', $ipAddress) : '';
    }

    private function reportKey(string $ipHash): string
    {
        return 'chikata:reports:ip:'.$ipHash;
    }

    /**
     * Return live stats, active bans, recent reports, and most-played game analytics for the owner admin panel.
     *
     * @return array{
     *     online_count: int,
     *     waiting_count: int,
     *     total_game_plays: int,
     *     game_stats: list<array{id: string, name: string, plays: int, percent: int}>,
     *     bans: list<array{ip_hash: string, nickname: string, reason: string, banned_at: int, expires_at: int}>,
     *     reports: list<array{id: string, offender_nickname: string, reporter_nickname: string, offender_ip_hash: string, reason: string, auto_banned: bool, reported_at: int}>
     * }
     */
    public function getAdminSnapshot(): array
    {
        $now = now()->getTimestamp();
        $rawBans = Cache::get(self::ADMIN_BANS_KEY, []);
        $activeBans = [];

        if (is_array($rawBans)) {
            foreach ($rawBans as $ipHash => $ban) {
                if (
                    is_string($ipHash)
                    && is_array($ban)
                    && is_int($ban['expires_at'] ?? null)
                    && $ban['expires_at'] > $now
                    && Cache::has($this->banKey($ipHash))
                ) {
                    $activeBans[$ipHash] = [
                        'ip_hash' => $ipHash,
                        'nickname' => is_string($ban['nickname'] ?? null) ? $ban['nickname'] : 'Stranger',
                        'reason' => is_string($ban['reason'] ?? null) ? $ban['reason'] : 'manual',
                        'banned_at' => is_int($ban['banned_at'] ?? null) ? $ban['banned_at'] : $now,
                        'expires_at' => $ban['expires_at'],
                    ];
                }
            }
        }

        Cache::put(self::ADMIN_BANS_KEY, $activeBans, 86400 * 30);

        $rawReports = Cache::get(self::ADMIN_REPORTS_KEY, []);
        $reports = [];

        if (is_array($rawReports)) {
            foreach ($rawReports as $entry) {
                if (
                    is_array($entry)
                    && is_string($entry['id'] ?? null)
                    && is_string($entry['offender_ip_hash'] ?? null)
                ) {
                    $reports[] = [
                        'id' => $entry['id'],
                        'offender_nickname' => is_string($entry['offender_nickname'] ?? null) ? $entry['offender_nickname'] : 'Stranger',
                        'reporter_nickname' => is_string($entry['reporter_nickname'] ?? null) ? $entry['reporter_nickname'] : 'User',
                        'offender_ip_hash' => $entry['offender_ip_hash'],
                        'reason' => is_string($entry['reason'] ?? null) ? $entry['reason'] : 'other',
                        'auto_banned' => (bool) ($entry['auto_banned'] ?? false),
                        'reported_at' => is_int($entry['reported_at'] ?? null) ? $entry['reported_at'] : $now,
                    ];
                }
            }
        }

        usort($activeBans, fn (array $a, array $b): int => $b['banned_at'] <=> $a['banned_at']);

        $rawStats = Cache::get(self::ADMIN_GAME_STATS_KEY, []);
        $counts = is_array($rawStats) ? $rawStats : [];
        $totalPlays = 0;

        foreach (self::GAME_LABELS as $gameId => $label) {
            $totalPlays += is_int($counts[$gameId] ?? null) ? max(0, $counts[$gameId]) : 0;
        }

        $gameStats = [];
        foreach (self::GAME_LABELS as $gameId => $label) {
            $plays = is_int($counts[$gameId] ?? null) ? max(0, $counts[$gameId]) : 0;
            $gameStats[] = [
                'id' => $gameId,
                'name' => $label,
                'plays' => $plays,
                'percent' => $totalPlays > 0 ? (int) round(($plays / $totalPlays) * 100) : 0,
            ];
        }

        usort($gameStats, fn (array $a, array $b): int => $b['plays'] <=> $a['plays']);

        return [
            'online_count' => $this->getOnlineCount(),
            'waiting_count' => $this->getWaitingCount(),
            'total_game_plays' => $totalPlays,
            'game_stats' => $gameStats,
            'bans' => array_values($activeBans),
            'reports' => $reports,
        ];
    }

    /**
     * Increment the play counter for a mini-game (used for Admin popularity analytics).
     */
    public function recordGamePlay(string $game): void
    {
        if (! array_key_exists($game, self::GAME_LABELS)) {
            return;
        }

        $existing = Cache::get(self::ADMIN_GAME_STATS_KEY, []);
        $counts = is_array($existing) ? $existing : [];
        $current = is_int($counts[$game] ?? null) ? max(0, $counts[$game]) : 0;
        $counts[$game] = $current + 1;

        Cache::put(self::ADMIN_GAME_STATS_KEY, $counts, 86400 * 365);
    }

    /**
     * Return the game ID with the highest number of recorded plays (or null if none yet).
     */
    public function getTopGame(): ?string
    {
        $rawStats = Cache::get(self::ADMIN_GAME_STATS_KEY, []);
        if (! is_array($rawStats) || $rawStats === []) {
            return null;
        }

        $topId = null;
        $topPlays = 0;

        foreach (self::GAME_LABELS as $gameId => $label) {
            $plays = is_int($rawStats[$gameId] ?? null) ? max(0, $rawStats[$gameId]) : 0;
            if ($plays > $topPlays) {
                $topPlays = $plays;
                $topId = $gameId;
            }
        }

        return $topId;
    }

    /**
     * Reset all game usage analytics counters.
     */
    public function resetGameStats(): void
    {
        Cache::forget(self::ADMIN_GAME_STATS_KEY);
    }

    /**
     * Manually ban a user by either their raw IP address or 64-char SHA-256 IP hash.
     */
    public function banByIpOrHash(
        string $target,
        string $reason = 'manual',
        int $ttlSeconds = 86400,
        string $nickname = 'Manual Ban',
    ): string {
        $cleaned = trim($target);
        $ipHash = preg_match('/^[a-f0-9]{64}$/i', $cleaned) === 1
            ? Str::lower($cleaned)
            : $this->hashIp($cleaned);

        if ($ipHash !== '') {
            $this->recordActiveBan(
                ipHash: $ipHash,
                nickname: $this->normalizeNickname($nickname),
                reason: Str::limit(trim($reason) !== '' ? trim($reason) : 'manual', 40, ''),
                ttlSeconds: max(60, min($ttlSeconds, 86400 * 30)),
            );
        }

        return $ipHash;
    }

    /**
     * Immediately remove an active IP ban and reset its report strike counter.
     */
    public function unbanByIpHash(string $ipHash): void
    {
        $cleaned = Str::lower(trim($ipHash));
        if ($cleaned === '') {
            return;
        }

        Cache::forget($this->banKey($cleaned));
        Cache::forget($this->reportKey($cleaned));

        $bans = Cache::get(self::ADMIN_BANS_KEY, []);
        if (is_array($bans) && isset($bans[$cleaned])) {
            unset($bans[$cleaned]);
            Cache::put(self::ADMIN_BANS_KEY, $bans, 86400 * 30);
        }
    }

    /**
     * Clear the recent abuse reports log.
     */
    public function clearReports(): void
    {
        Cache::forget(self::ADMIN_REPORTS_KEY);
    }

    /**
     * Flush any stale entries from the matchmaking waiting queue.
     */
    public function clearQueue(): void
    {
        Cache::lock(self::QUEUE_LOCK_KEY, 5)->block(5, function (): void {
            Cache::put(self::QUEUE_KEY, [], self::PEER_TTL_SECONDS);
            Cache::put(self::WAITING_COUNT_KEY, 0, self::WAITING_COUNT_TTL_SECONDS);
        });
    }

    private function recordActiveBan(
        string $ipHash,
        string $nickname,
        string $reason,
        int $ttlSeconds,
    ): void {
        $now = now()->getTimestamp();
        Cache::put($this->banKey($ipHash), true, $ttlSeconds);

        $bans = Cache::get(self::ADMIN_BANS_KEY, []);
        $map = is_array($bans) ? $bans : [];
        $map[$ipHash] = [
            'ip_hash' => $ipHash,
            'nickname' => $nickname,
            'reason' => $reason,
            'banned_at' => $now,
            'expires_at' => $now + $ttlSeconds,
        ];

        Cache::put(self::ADMIN_BANS_KEY, $map, 86400 * 30);
    }

    /**
     * @param  array{id: string, offender_nickname: string, reporter_nickname: string, offender_ip_hash: string, reason: string, auto_banned: bool, reported_at: int}  $entry
     */
    private function recordAdminReport(array $entry): void
    {
        $existing = Cache::get(self::ADMIN_REPORTS_KEY, []);
        $list = is_array($existing) ? $existing : [];
        array_unshift($list, $entry);
        $list = array_slice($list, 0, 50);

        Cache::put(self::ADMIN_REPORTS_KEY, $list, 86400 * 14);
    }

    private function banKey(string $ipHash): string
    {
        return 'chikata:ban:ip:'.$ipHash;
    }
}
