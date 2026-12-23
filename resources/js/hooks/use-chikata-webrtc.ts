import { useCallback, useEffect, useRef, useState } from 'react';
import {
    fetchSignal as fetchSignalRoute,
    heartbeat as heartbeatRoute,
    iceServers as iceServersRoute,
    join as joinRoute,
    leave as leaveRoute,
    message as messageRoute,
    register as registerRoute,
    report as reportRoute,
    signal as signalRoute,
    trackGame as trackGameRoute,
} from '@/actions/App/Http/Controllers/ChikataController';
import {
    applyChessMove,
    type ChessBoard,
    type ChessColor,
    createInitialChessBoard,
    evaluateChessStatus,
    getLegalChessMoves,
} from '@/lib/chikata-chess';
import {
    checkConnect4Winner,
    type Connect4Disc,
    createEmptyConnect4Board,
    createSeededMemoryDeck,
    createShuffledMemoryDeck,
    dropConnect4Disc,
    FLAG_SCENARIOS,
    HENYO_WORDS,
    pickUnseenIndex,
    seededIndex,
    TOT_PAIRS,
    WYR_QUESTIONS,
} from '@/lib/chikata-minigames';
import {
    type BroadcastClientConfig,
    type ChikataEcho,
    chikataGet,
    chikataPost,
    createChikataEcho,
} from '@/lib/chikata-echo';
import { chikataSfx } from '@/lib/chikata-sfx';

export type CallStatus =
    | 'idle'
    | 'requesting_media'
    | 'ready'
    | 'searching'
    | 'connecting'
    | 'connected'
    | 'disconnected';

export type PeerGender = 'boy' | 'girl' | 'other';
export type MeetPreference = 'any' | 'boy' | 'girl';

export interface StartChatProfile {
    nickname: string;
    interests: string[];
    gender: PeerGender;
    prefer: MeetPreference;
}

export type ReportReason = 'inappropriate' | 'harassment' | 'spam' | 'other';

export type GameType =
    | 'rps'
    | 'ttt'
    | 'tod'
    | 'chess'
    | 'henyo'
    | 'tot'
    | 'c4'
    | 'wyr'
    | 'mem'
    | 'flag';

export interface FlagState {
    scenarioIndex: number;
    myChoice: 'red' | 'green' | null;
    partnerChoice: 'red' | 'green' | null;
    matches: number;
    rounds: number;
}

export interface HenyoState {
    word: string | null;
    category: string | null;
    amClueGiver: boolean;
    myScore: number;
    partnerScore: number;
}

export interface TotState {
    pairIndex: number;
    round: number;
    matches: number;
    myChoice: 'a' | 'b' | null;
    partnerChoice: 'a' | 'b' | null;
    finished: boolean;
}

export interface Connect4State {
    board: (Connect4Disc | null)[];
    myDisc: Connect4Disc;
    turn: Connect4Disc;
    winner: Connect4Disc | 'draw' | null;
    lastIndex: number | null;
    myScore: number;
    partnerScore: number;
}

export interface WyrState {
    questionIndex: number;
    myChoice: 'a' | 'b' | null;
    partnerChoice: 'a' | 'b' | null;
}

export interface MemoryState {
    cards: number[];
    flipped: number[];
    matched: number[];
    myTurn: boolean;
    myScore: number;
    partnerScore: number;
    winner: 'self' | 'partner' | 'draw' | null;
}

export interface ChessState {
    board: ChessBoard;
    myColor: ChessColor;
    turn: ChessColor;
    inCheck: boolean;
    winner: ChessColor | 'draw' | null;
    lastMove: [number, number] | null;
    myScore: number;
    partnerScore: number;
}

export type RpsChoice = 'rock' | 'paper' | 'scissors';

export type TttMark = 'X' | 'O';

export interface TttState {
    board: (TttMark | null)[];
    myMark: TttMark;
    turn: TttMark;
    winner: TttMark | 'draw' | null;
    myScore: number;
    partnerScore: number;
}

export interface TodState {
    mode: 'truth' | 'dare' | null;
    prompt: string | null;
    pickedBy: 'self' | 'partner' | null;
    cooldownUntil: number;
}

export interface RpsState {
    isOpen: boolean;
    hasChallenge: boolean;
    round: number;
    myChoice: RpsChoice | null;
    partnerChoice: RpsChoice | null;
    myScore: number;
    partnerScore: number;
}

export interface PartnerInfo {
    nickname: string;
    interests: string[];
}

export interface ChatMessage {
    id: string;
    sender: 'self' | 'partner' | 'system';
    nickname: string;
    text: string;
    sentAt: string;
}

interface SessionResponse {
    peer_id: string;
    peer_token: string;
}

interface JoinResponse {
    status: 'waiting' | 'matched' | 'idle';
    room_id?: string;
    initiator?: boolean;
    partner?: PartnerInfo;
    shared_interests?: string[];
}

interface MatchFoundEvent {
    room_id: string;
    initiator: boolean;
    partner: PartnerInfo;
    shared_interests: string[];
}

interface SignalEvent {
    room_id: string;
    sender_id: string;
    type:
        | 'ready'
        | 'offer'
        | 'answer'
        | 'ice-candidate'
        | 'ice-batch'
        | 'game'
        | 'typing'
        | 'media';
    payload: Record<string, unknown> | null;
}

interface ChatBroadcastEvent {
    id: string;
    room_id: string;
    sender_id: string;
    nickname: string;
    message: string;
    sent_at: string;
}

interface PeerDisconnectedEvent {
    room_id: string;
    peer_id: string;
    reason: string;
}

const DEFAULT_RTC_CONFIG: RTCConfiguration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' },
    ],
};

const INITIAL_RPS_STATE: RpsState = {
    isOpen: false,
    hasChallenge: false,
    round: 1,
    myChoice: null,
    partnerChoice: null,
    myScore: 0,
    partnerScore: 0,
};

const INITIAL_TTT_STATE: TttState = {
    board: Array<TttMark | null>(9).fill(null),
    myMark: 'X',
    turn: 'X',
    winner: null,
    myScore: 0,
    partnerScore: 0,
};

const INITIAL_TOD_STATE: TodState = {
    mode: null,
    prompt: null,
    pickedBy: null,
    cooldownUntil: 0,
};

function createInitialChessState(myColor: ChessColor = 'w'): ChessState {
    return {
        board: createInitialChessBoard(),
        myColor,
        turn: 'w',
        inCheck: false,
        winner: null,
        lastMove: null,
        myScore: 0,
        partnerScore: 0,
    };
}

const TTT_WIN_LINES: [number, number, number][] = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
];

function checkTttWinner(board: (TttMark | null)[]): TttMark | 'draw' | null {
    for (const [a, b, c] of TTT_WIN_LINES) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return board[a];
        }
    }

    return board.every((cell) => cell !== null) ? 'draw' : null;
}

function resolveRpsOutcome(
    mine: RpsChoice,
    theirs: RpsChoice,
): 'win' | 'lose' | 'draw' {
    if (mine === theirs) {
        return 'draw';
    }

    if (
        (mine === 'rock' && theirs === 'scissors') ||
        (mine === 'paper' && theirs === 'rock') ||
        (mine === 'scissors' && theirs === 'paper')
    ) {
        return 'win';
    }

    return 'lose';
}

function createSystemMessage(text: string): ChatMessage {
    return {
        id: `sys-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        sender: 'system',
        nickname: 'Chikata',
        text,
        sentAt: new Date().toISOString(),
    };
}

export function useChikataWebRtc(broadcastConfig?: BroadcastClientConfig) {
    const [status, setStatus] = useState<CallStatus>('idle');
    const [connectionDetail, setConnectionDetail] = useState<string>(
        'Waiting for peer...',
    );
    const [mediaError, setMediaError] = useState<string | null>(null);
    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
    const [partner, setPartner] = useState<PartnerInfo | null>(null);
    const [sharedInterests, setSharedInterests] = useState<string[]>([]);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isMuted, setIsMuted] = useState(false);
    const [isCameraOff, setIsCameraOff] = useState(false);
    const [partnerCameraOff, setPartnerCameraOff] = useState(false);
    const [isSoundMuted, setIsSoundMuted] = useState(false);
    const [partnerTyping, setPartnerTyping] = useState(false);
    const isCameraOffRef = useRef(false);
    const [activeGame, setActiveGameState] = useState<GameType>('rps');
    const activeGameRef = useRef<GameType>('rps');
    const setActiveGame = useCallback((game: GameType) => {
        activeGameRef.current = game;
        setActiveGameState(game);
    }, []);
    const [isGamesExpanded, setIsGamesExpanded] = useState(false);
    const isGamesExpandedRef = useRef(false);
    const [rps, setRps] = useState<RpsState>(INITIAL_RPS_STATE);
    const [ttt, setTtt] = useState<TttState>(INITIAL_TTT_STATE);
    const [tod, setTod] = useState<TodState>(INITIAL_TOD_STATE);
    const [chess, setChess] = useState<ChessState>(() =>
        createInitialChessState('w'),
    );
    const [henyo, setHenyo] = useState<HenyoState>({
        word: null,
        category: null,
        amClueGiver: true,
        myScore: 0,
        partnerScore: 0,
    });
    const [tot, setTot] = useState<TotState>({
        pairIndex: 0,
        round: 1,
        matches: 0,
        myChoice: null,
        partnerChoice: null,
        finished: false,
    });
    const [c4, setC4] = useState<Connect4State>({
        board: createEmptyConnect4Board(),
        myDisc: 'R',
        turn: 'R',
        winner: null,
        lastIndex: null,
        myScore: 0,
        partnerScore: 0,
    });
    const [wyr, setWyr] = useState<WyrState>({
        questionIndex: 0,
        myChoice: null,
        partnerChoice: null,
    });
    const [flag, setFlag] = useState<FlagState>({
        scenarioIndex: 0,
        myChoice: null,
        partnerChoice: null,
        matches: 0,
        rounds: 0,
    });
    const [mem, setMem] = useState<MemoryState>({
        cards: createSeededMemoryDeck('chikata'),
        flipped: [],
        matched: [],
        myTurn: true,
        myScore: 0,
        partnerScore: 0,
        winner: null,
    });

    const rpsRef = useRef<RpsState>(INITIAL_RPS_STATE);
    const tttRef = useRef<TttState>(INITIAL_TTT_STATE);
    const chessRef = useRef<ChessState>(createInitialChessState('w'));
    const henyoRef = useRef<HenyoState>(henyo);
    const totRef = useRef<TotState>(tot);
    const c4Ref = useRef<Connect4State>(c4);
    const wyrRef = useRef<WyrState>(wyr);
    const flagRef = useRef<FlagState>(flag);
    const memRef = useRef<MemoryState>(mem);
    const memFlipTimerRef = useRef<number | null>(null);
    const trackedRoomGamesRef = useRef<Set<string>>(new Set());
    const seenFlagRef = useRef<Set<number>>(new Set());
    const seenWyrRef = useRef<Set<number>>(new Set());
    const seenTotRef = useRef<Set<number>>(new Set());
    const seenHenyoRef = useRef<Set<number>>(new Set());
    const todClicksRef = useRef<number[]>([]);

    const updateHenyo = useCallback(
        (updater: (prev: HenyoState) => HenyoState) => {
            const next = updater(henyoRef.current);
            henyoRef.current = next;
            setHenyo(next);
            return next;
        },
        [],
    );

    const updateTot = useCallback((updater: (prev: TotState) => TotState) => {
        const next = updater(totRef.current);
        totRef.current = next;
        setTot(next);
        return next;
    }, []);

    const updateC4 = useCallback(
        (updater: (prev: Connect4State) => Connect4State) => {
            const next = updater(c4Ref.current);
            c4Ref.current = next;
            setC4(next);
            return next;
        },
        [],
    );

    const updateWyr = useCallback((updater: (prev: WyrState) => WyrState) => {
        const next = updater(wyrRef.current);
        wyrRef.current = next;
        setWyr(next);
        return next;
    }, []);

    const updateFlag = useCallback(
        (updater: (prev: FlagState) => FlagState) => {
            const next = updater(flagRef.current);
            flagRef.current = next;
            setFlag(next);
            return next;
        },
        [],
    );

    const updateMem = useCallback(
        (updater: (prev: MemoryState) => MemoryState) => {
            const next = updater(memRef.current);
            memRef.current = next;
            setMem(next);
            return next;
        },
        [],
    );

    const updateChess = useCallback(
        (updater: (prev: ChessState) => ChessState) => {
            const next = updater(chessRef.current);
            chessRef.current = next;
            setChess(next);
            return next;
        },
        [],
    );

    const updateRps = useCallback((updater: (prev: RpsState) => RpsState) => {
        const next = updater(rpsRef.current);
        rpsRef.current = next;
        setRps(next);
        return next;
    }, []);

    const updateTtt = useCallback((updater: (prev: TttState) => TttState) => {
        const next = updater(tttRef.current);
        tttRef.current = next;
        setTtt(next);
        return next;
    }, []);

    const peerIdRef = useRef<string | null>(null);
    const peerTokenRef = useRef<string | null>(null);
    const roomIdRef = useRef<string | null>(null);
    const profileRef = useRef<StartChatProfile>({
        nickname: '',
        interests: [],
        gender: 'other',
        prefer: 'any',
    });

    const echoRef = useRef<ChikataEcho | null>(null);
    const rtcConfigRef = useRef<RTCConfiguration>(DEFAULT_RTC_CONFIG);
    const localStreamRef = useRef<MediaStream | null>(null);
    const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
    const dataChannelRef = useRef<RTCDataChannel | null>(null);
    const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
    const outgoingIceBatchRef = useRef<Record<string, unknown>[]>([]);
    const gatheredIceRef = useRef<Record<string, unknown>[]>([]);
    const partnerReadyRef = useRef(false);
    const outgoingIceTimerRef = useRef<number | null>(null);
    const iceRestartTimerRef = useRef<number | null>(null);
    const iceRestartCountRef = useRef(0);
    const offerSentRef = useRef(false);
    const isInitiatorRef = useRef(false);
    const disconnectGraceTimerRef = useRef<number | null>(null);
    const handshakeRetryTimerRef = useRef<number | null>(null);
    const typingTimeoutRef = useRef<number | null>(null);
    const lastTypingSentAtRef = useRef(0);
    const soundMutedRef = useRef(false);
    const skipLockRef = useRef(false);

    const playSfx = useCallback((fn: () => void) => {
        if (!soundMutedRef.current) {
            fn();
        }
    }, []);

    const sendSignal = useCallback(
        async (
            roomId: string,
            type:
                | 'ready'
                | 'offer'
                | 'answer'
                | 'ice-candidate'
                | 'ice-batch'
                | 'game'
                | 'typing'
                | 'media',
            payload: Record<string, unknown> | null = null,
        ) => {
            if (!peerIdRef.current || !peerTokenRef.current) {
                return;
            }

            // Send high-frequency game, typing & media state events directly P2P over WebRTC DataChannel
            // (0 server load on Render, ~15ms latency!) with automatic HTTP fallback
            const dc = dataChannelRef.current;
            if (
                (type === 'game' || type === 'typing' || type === 'media') &&
                dc &&
                dc.readyState === 'open'
            ) {
                try {
                    dc.send(
                        JSON.stringify({
                            room_id: roomId,
                            sender_id: peerIdRef.current,
                            type,
                            payload,
                        }),
                    );
                    return;
                } catch {
                    // Fall back to HTTP signaling below
                }
            }

            await chikataPost(signalRoute.url(), {
                peer_id: peerIdRef.current,
                peer_token: peerTokenRef.current,
                room_id: roomId,
                type,
                payload,
            });
        },
        [],
    );

    const teardownPeerConnection = useCallback(() => {
        if (disconnectGraceTimerRef.current !== null) {
            window.clearTimeout(disconnectGraceTimerRef.current);
            disconnectGraceTimerRef.current = null;
        }

        if (handshakeRetryTimerRef.current !== null) {
            window.clearInterval(handshakeRetryTimerRef.current);
            handshakeRetryTimerRef.current = null;
        }

        if (typingTimeoutRef.current !== null) {
            window.clearTimeout(typingTimeoutRef.current);
            typingTimeoutRef.current = null;
        }

        if (outgoingIceTimerRef.current !== null) {
            window.clearTimeout(outgoingIceTimerRef.current);
            outgoingIceTimerRef.current = null;
        }
        if (iceRestartTimerRef.current !== null) {
            window.clearTimeout(iceRestartTimerRef.current);
            iceRestartTimerRef.current = null;
        }
        outgoingIceBatchRef.current = [];
        gatheredIceRef.current = [];
        partnerReadyRef.current = false;

        setPartnerTyping(false);
        setPartnerCameraOff(false);

        if (dataChannelRef.current) {
            dataChannelRef.current.onmessage = null;
            dataChannelRef.current.onopen = null;
            dataChannelRef.current.onclose = null;
            dataChannelRef.current.close();
            dataChannelRef.current = null;
        }

        if (peerConnectionRef.current) {
            peerConnectionRef.current.onicecandidate = null;
            peerConnectionRef.current.ontrack = null;
            peerConnectionRef.current.oniceconnectionstatechange = null;
            peerConnectionRef.current.onconnectionstatechange = null;
            peerConnectionRef.current.close();
            peerConnectionRef.current = null;
        }

        pendingCandidatesRef.current = [];
        offerSentRef.current = false;
        isInitiatorRef.current = false;
        setRemoteStream(null);
        setActiveGame('rps');
        isGamesExpandedRef.current = false;
        setIsGamesExpanded(false);
        rpsRef.current = INITIAL_RPS_STATE;
        setRps(INITIAL_RPS_STATE);
        tttRef.current = INITIAL_TTT_STATE;
        setTtt(INITIAL_TTT_STATE);
        todClicksRef.current = [];
        setTod(INITIAL_TOD_STATE);
        const resetBoard = createInitialChessState('w');
        chessRef.current = resetBoard;
        setChess(resetBoard);
    }, []);

    const leaveRoomChannel = useCallback(() => {
        if (echoRef.current && roomIdRef.current) {
            echoRef.current.leave(`chikata.room.${roomIdRef.current}`);
        }
        roomIdRef.current = null;
    }, []);

    const flushPendingIceCandidates = useCallback(async (pc: RTCPeerConnection) => {
        const queued = [...pendingCandidatesRef.current];
        pendingCandidatesRef.current = [];

        for (const candidate of queued) {
            try {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch {
                // Ignore stale ICE candidates from previous negotiation
            }
        }
    }, []);

    const enterRoom = useCallback(
        (
            roomId: string,
            initiator: boolean,
            matchedPartner: PartnerInfo,
            commonInterests: string[],
        ) => {
            // Prevent duplicate room setup if both WebSocket and heartbeat deliver the same match
            if (roomIdRef.current === roomId && peerConnectionRef.current) {
                return;
            }

            teardownPeerConnection();
            leaveRoomChannel();

            roomIdRef.current = roomId;
            isInitiatorRef.current = initiator;
            offerSentRef.current = false;
            trackedRoomGamesRef.current.clear();
            gatheredIceRef.current = [];
            partnerReadyRef.current = false;
            iceRestartCountRef.current = 0;
            if (iceRestartTimerRef.current !== null) {
                window.clearTimeout(iceRestartTimerRef.current);
                iceRestartTimerRef.current = null;
            }
            const freshTtt: TttState = {
                ...INITIAL_TTT_STATE,
                myMark: initiator ? 'X' : 'O',
            };
            tttRef.current = freshTtt;
            setTtt(freshTtt);

            const freshChess = createInitialChessState(initiator ? 'w' : 'b');
            chessRef.current = freshChess;
            setChess(freshChess);

            const freshHenyo: HenyoState = {
                word: null,
                category: null,
                amClueGiver: initiator,
                myScore: 0,
                partnerScore: 0,
            };
            henyoRef.current = freshHenyo;
            setHenyo(freshHenyo);

            const freshTot: TotState = {
                pairIndex: seededIndex(`tot-${roomId}`, TOT_PAIRS.length),
                round: 1,
                matches: 0,
                myChoice: null,
                partnerChoice: null,
                finished: false,
            };
            totRef.current = freshTot;
            setTot(freshTot);

            const freshC4: Connect4State = {
                board: createEmptyConnect4Board(),
                myDisc: initiator ? 'R' : 'Y',
                turn: 'R',
                winner: null,
                lastIndex: null,
                myScore: 0,
                partnerScore: 0,
            };
            c4Ref.current = freshC4;
            setC4(freshC4);

            const freshWyr: WyrState = {
                questionIndex: seededIndex(`wyr-${roomId}`, WYR_QUESTIONS.length),
                myChoice: null,
                partnerChoice: null,
            };
            wyrRef.current = freshWyr;
            setWyr(freshWyr);

            if (memFlipTimerRef.current !== null) {
                window.clearTimeout(memFlipTimerRef.current);
                memFlipTimerRef.current = null;
            }
            const freshMem: MemoryState = {
                cards: createSeededMemoryDeck(`mem-${roomId}`),
                flipped: [],
                matched: [],
                myTurn: initiator,
                myScore: 0,
                partnerScore: 0,
                winner: null,
            };
            memRef.current = freshMem;
            setMem(freshMem);

            const freshFlag: FlagState = {
                scenarioIndex: seededIndex(
                    `${roomId}:flag`,
                    FLAG_SCENARIOS.length,
                ),
                myChoice: null,
                partnerChoice: null,
                matches: 0,
                rounds: 0,
            };
            flagRef.current = freshFlag;
            setFlag(freshFlag);

            seenFlagRef.current = new Set([freshFlag.scenarioIndex]);
            seenWyrRef.current = new Set([wyrRef.current.questionIndex]);
            seenTotRef.current = new Set([totRef.current.pairIndex]);
            seenHenyoRef.current = new Set();

            setPartner(matchedPartner);
            setSharedInterests(commonInterests);
            setConnectionDetail('Waiting for peer...');
            setStatus('connecting');

            const introMessages: ChatMessage[] = [
                createSystemMessage(
                    `Connected with ${matchedPartner.nickname}.`,
                ),
            ];

            if (commonInterests.length > 0) {
                introMessages.push(
                    createSystemMessage(
                        `Shared: ${commonInterests.join(', ')}`,
                    ),
                );
            }

            setMessages(introMessages);

            const pc = new RTCPeerConnection({
                ...rtcConfigRef.current,
                bundlePolicy: 'max-bundle',
                rtcpMuxPolicy: 'require',
                iceCandidatePoolSize: 6,
            });
            peerConnectionRef.current = pc;

            const replayGatheredIce = () => {
                if (
                    roomIdRef.current !== roomId ||
                    gatheredIceRef.current.length === 0
                ) {
                    return;
                }
                const all = [...gatheredIceRef.current];
                for (let i = 0; i < all.length; i += 20) {
                    const chunk = all.slice(i, i + 20);
                    void sendSignal(roomId, 'ice-batch', {
                        candidates: chunk,
                    }).catch(() => {});
                }
            };

            const handleIncomingSignal = async (event: SignalEvent) => {
                if (
                    event.sender_id === peerIdRef.current ||
                    roomIdRef.current !== roomId
                ) {
                    return;
                }

                const activePc = peerConnectionRef.current;
                if (!activePc) {
                    return;
                }

                const wasPartnerReady = partnerReadyRef.current;
                if (
                    event.type === 'ready' ||
                    event.type === 'offer' ||
                    event.type === 'answer'
                ) {
                    partnerReadyRef.current = true;
                }

                try {
                    if (event.type === 'ready') {
                        if (isInitiatorRef.current && !activePc.remoteDescription) {
                            setConnectionDetail('Sending video offer...');
                            if (!offerSentRef.current) {
                                offerSentRef.current = true;
                                const prebuilt = await prebuiltOfferPromise;
                                const offer =
                                    prebuilt ??
                                    activePc.localDescription ??
                                    (await (async () => {
                                        const created =
                                            await activePc.createOffer();
                                        await activePc.setLocalDescription(
                                            created,
                                        );
                                        return created;
                                    })());
                                await sendSignal(roomId, 'offer', {
                                    type: offer.type,
                                    sdp: offer.sdp,
                                });
                            } else if (activePc.localDescription) {
                                // Re-send existing offer in case partner missed the first one
                                await sendSignal(roomId, 'offer', {
                                    type: activePc.localDescription.type,
                                    sdp: activePc.localDescription.sdp,
                                });
                            }
                            replayGatheredIce();
                            setConnectionDetail('Offer sent, waiting for answer...');
                        } else if (!isInitiatorRef.current && !activePc.remoteDescription) {
                            setConnectionDetail('Waiting for video offer...');
                            await sendSignal(roomId, 'ready');
                        }
                    } else if (event.type === 'offer' && event.payload) {
                        if (activePc.signalingState !== 'stable') {
                            return;
                        }
                        setConnectionDetail('Answering video offer...');
                        const description =
                            typeof event.payload.signal_id === 'string' &&
                            peerIdRef.current &&
                            peerTokenRef.current
                                ? await chikataGet<RTCSessionDescriptionInit>(
                                      fetchSignalRoute.url({
                                          roomId,
                                          signalId: event.payload.signal_id,
                                      }),
                                      peerIdRef.current,
                                      peerTokenRef.current,
                                  )
                                : (event.payload as unknown as RTCSessionDescriptionInit);

                        const normalizedDesc: RTCSessionDescriptionInit = {
                            type: description.type,
                            sdp: description.sdp
                                ? `${description.sdp.replace(/\r?\n/g, '\r\n').replace(/(\r\n)+$/, '')}\r\n`
                                : undefined,
                        };

                        await activePc.setRemoteDescription(
                            new RTCSessionDescription(normalizedDesc),
                        );
                        await flushPendingIceCandidates(activePc);

                        const answer = await activePc.createAnswer();
                        await activePc.setLocalDescription(answer);
                        await sendSignal(roomId, 'answer', {
                            type: answer.type,
                            sdp: answer.sdp,
                        });
                        replayGatheredIce();
                        setConnectionDetail('Connecting video...');
                    } else if (event.type === 'answer' && event.payload) {
                        if (activePc.signalingState !== 'have-local-offer') {
                            return;
                        }
                        setConnectionDetail('Connecting video...');
                        const description =
                            typeof event.payload.signal_id === 'string' &&
                            peerIdRef.current &&
                            peerTokenRef.current
                                ? await chikataGet<RTCSessionDescriptionInit>(
                                      fetchSignalRoute.url({
                                          roomId,
                                          signalId: event.payload.signal_id,
                                      }),
                                      peerIdRef.current,
                                      peerTokenRef.current,
                                  )
                                : (event.payload as unknown as RTCSessionDescriptionInit);

                        const normalizedDesc: RTCSessionDescriptionInit = {
                            type: description.type,
                            sdp: description.sdp
                                ? `${description.sdp.replace(/\r?\n/g, '\r\n').replace(/(\r\n)+$/, '')}\r\n`
                                : undefined,
                        };

                        await activePc.setRemoteDescription(
                            new RTCSessionDescription(normalizedDesc),
                        );
                        await flushPendingIceCandidates(activePc);
                        if (!wasPartnerReady || gatheredIceRef.current.length > 0) {
                            replayGatheredIce();
                        }
                    } else if (event.type === 'ice-candidate' && event.payload) {
                        const candidate =
                            event.payload as unknown as RTCIceCandidateInit;
                        if (activePc.remoteDescription) {
                            await activePc.addIceCandidate(
                                new RTCIceCandidate(candidate),
                            );
                        } else {
                            pendingCandidatesRef.current.push(candidate);
                        }
                    } else if (
                        event.type === 'ice-batch' &&
                        event.payload &&
                        Array.isArray(event.payload.candidates)
                    ) {
                        for (const raw of event.payload.candidates) {
                            const candidate =
                                raw as unknown as RTCIceCandidateInit;
                            if (activePc.remoteDescription) {
                                await activePc
                                    .addIceCandidate(
                                        new RTCIceCandidate(candidate),
                                    )
                                    .catch(() => {});
                            } else {
                                pendingCandidatesRef.current.push(candidate);
                            }
                        }
                    } else if (event.type === 'game' && event.payload) {
                        const gameKind: GameType =
                            event.payload.game === 'ttt' ||
                            event.payload.game === 'tod' ||
                            event.payload.game === 'chess' ||
                            event.payload.game === 'henyo' ||
                            event.payload.game === 'tot' ||
                            event.payload.game === 'c4' ||
                            event.payload.game === 'wyr' ||
                            event.payload.game === 'mem' ||
                            event.payload.game === 'flag' ||
                            event.payload.game === 'rps'
                                ? event.payload.game
                                : 'rps';
                        const action = event.payload.action;

                        if (action === 'switch') {
                            setActiveGame(gameKind);
                            updateRps((prev) => ({
                                ...prev,
                                hasChallenge: !prev.isOpen,
                            }));
                        } else if (action === 'expand') {
                            if (typeof event.payload.game === 'string') {
                                setActiveGame(gameKind);
                            }
                            isGamesExpandedRef.current = true;
                            setIsGamesExpanded(true);
                            updateRps((prev) => ({
                                ...prev,
                                isOpen: true,
                                hasChallenge: false,
                            }));
                        } else if (action === 'collapse') {
                            isGamesExpandedRef.current = false;
                            setIsGamesExpanded(false);
                        } else if (gameKind === 'ttt') {
                            if (
                                action === 'move' &&
                                typeof event.payload.cell === 'number'
                            ) {
                                const cellIdx = event.payload.cell;
                                setActiveGame('ttt');
                                updateRps((prev) => ({
                                    ...prev,
                                    hasChallenge: !prev.isOpen,
                                }));
                                updateTtt((prev) => {
                                    const partnerMark: TttMark =
                                        prev.myMark === 'X' ? 'O' : 'X';
                                    if (
                                        prev.winner !== null ||
                                        prev.turn !== partnerMark ||
                                        cellIdx < 0 ||
                                        cellIdx > 8 ||
                                        prev.board[cellIdx] !== null
                                    ) {
                                        return prev;
                                    }

                                    const nextBoard = [...prev.board];
                                    nextBoard[cellIdx] = partnerMark;
                                    const winner = checkTttWinner(nextBoard);

                                    if (winner === partnerMark) {
                                        playSfx(chikataSfx.lose);
                                    } else if (winner === 'draw') {
                                        playSfx(chikataSfx.draw);
                                    } else {
                                        playSfx(chikataSfx.message);
                                    }

                                    return {
                                        ...prev,
                                        board: nextBoard,
                                        turn: prev.myMark,
                                        winner,
                                        partnerScore:
                                            winner === partnerMark
                                                ? prev.partnerScore + 1
                                                : prev.partnerScore,
                                    };
                                });
                            } else if (action === 'reset') {
                                setActiveGame('ttt');
                                updateTtt((prev) => ({
                                    ...prev,
                                    board: Array<TttMark | null>(9).fill(null),
                                    myMark: prev.myMark === 'X' ? 'O' : 'X',
                                    turn: 'X',
                                    winner: null,
                                }));
                            }
                        } else if (gameKind === 'chess') {
                            if (
                                action === 'move' &&
                                typeof event.payload.cell === 'number'
                            ) {
                                const encoded = event.payload.cell;
                                const from = Math.floor(encoded / 64);
                                const to = encoded % 64;
                                setActiveGame('chess');
                                updateRps((prev) => ({
                                    ...prev,
                                    hasChallenge: !prev.isOpen,
                                }));
                                updateChess((prev) => {
                                    const partnerColor: ChessColor =
                                        prev.myColor === 'w' ? 'b' : 'w';
                                    if (
                                        prev.winner !== null ||
                                        prev.turn !== partnerColor ||
                                        prev.board[from]?.color !== partnerColor
                                    ) {
                                        return prev;
                                    }
                                    const legal = getLegalChessMoves(
                                        prev.board,
                                        from,
                                    );
                                    if (!legal.includes(to)) {
                                        return prev;
                                    }

                                    const nextBoard = applyChessMove(
                                        prev.board,
                                        from,
                                        to,
                                    );
                                    const { inCheck, winner } =
                                        evaluateChessStatus(
                                            nextBoard,
                                            prev.myColor,
                                        );

                                    if (winner === partnerColor) {
                                        playSfx(chikataSfx.lose);
                                    } else if (winner === 'draw') {
                                        playSfx(chikataSfx.draw);
                                    } else {
                                        playSfx(chikataSfx.message);
                                    }

                                    return {
                                        ...prev,
                                        board: nextBoard,
                                        turn: prev.myColor,
                                        inCheck,
                                        winner,
                                        lastMove: [from, to],
                                        partnerScore:
                                            winner === partnerColor
                                                ? prev.partnerScore + 1
                                                : prev.partnerScore,
                                    };
                                });
                            } else if (action === 'reset') {
                                setActiveGame('chess');
                                updateChess((prev) => ({
                                    ...prev,
                                    board: createInitialChessBoard(),
                                    myColor: prev.myColor === 'w' ? 'b' : 'w',
                                    turn: 'w',
                                    inCheck: false,
                                    winner: null,
                                    lastMove: null,
                                }));
                            }
                        } else if (gameKind === 'tod') {
                            if (action === 'cooldown') {
                                const seconds =
                                    typeof event.payload.round === 'number' &&
                                    event.payload.round > 0
                                        ? Math.min(event.payload.round, 30)
                                        : 10;
                                todClicksRef.current = [];
                                setActiveGame('tod');
                                setTod((prev) => ({
                                    ...prev,
                                    cooldownUntil: Date.now() + seconds * 1000,
                                }));
                            } else if (
                                action === 'draw' &&
                                (event.payload.choice === 'truth' ||
                                    event.payload.choice === 'dare') &&
                                typeof event.payload.prompt === 'string'
                            ) {
                                const now = Date.now();
                                const recent = todClicksRef.current.filter(
                                    (ts) => now - ts < 3000,
                                );
                                recent.push(now);
                                todClicksRef.current = recent;

                                const hitLimit = recent.length >= 3;
                                if (hitLimit) {
                                    todClicksRef.current = [];
                                }

                                setActiveGame('tod');
                                updateRps((prev) => ({
                                    ...prev,
                                    hasChallenge: !prev.isOpen,
                                }));
                                setTod((prev) => ({
                                    mode: event.payload!.choice as
                                        | 'truth'
                                        | 'dare',
                                    prompt: event.payload!.prompt as string,
                                    pickedBy: 'partner',
                                    cooldownUntil: hitLimit
                                        ? now + 10000
                                        : prev.cooldownUntil,
                                }));
                                 playSfx(chikataSfx.message);
                             }
                         } else if (gameKind === 'henyo') {
                             if (
                                 action === 'draw' &&
                                 typeof event.payload.prompt === 'string'
                             ) {
                                 const [word, category] =
                                     event.payload.prompt.split('|');
                                 setActiveGame('henyo');
                                 updateRps((prev) => ({
                                     ...prev,
                                     hasChallenge: !prev.isOpen,
                                 }));
                                 updateHenyo((prev) => ({
                                     ...prev,
                                     word: word ?? null,
                                     category: category ?? 'Pinoy',
                                     amClueGiver: false,
                                 }));
                                 playSfx(chikataSfx.message);
                             } else if (action === 'correct') {
                                 setActiveGame('henyo');
                                 updateHenyo((prev) => ({
                                     ...prev,
                                     word: null,
                                     category: null,
                                     amClueGiver: !prev.amClueGiver,
                                     myScore: prev.amClueGiver
                                         ? prev.myScore
                                         : prev.myScore + 1,
                                     partnerScore: prev.amClueGiver
                                         ? prev.partnerScore + 1
                                         : prev.partnerScore,
                                 }));
                                 playSfx(chikataSfx.win);
                             } else if (action === 'reset') {
                                 setActiveGame('henyo');
                                 updateHenyo((prev) => ({
                                     ...prev,
                                     word: null,
                                     category: null,
                                     amClueGiver: !prev.amClueGiver,
                                 }));
                             }
                         } else if (gameKind === 'tot') {
                             if (
                                 action === 'pick' &&
                                 (event.payload.choice === 'a' ||
                                     event.payload.choice === 'b')
                             ) {
                                 const partnerPick = event.payload.choice;
                                 setActiveGame('tot');
                                 updateRps((prev) => ({
                                     ...prev,
                                     hasChallenge: !prev.isOpen,
                                 }));
                                 updateTot((prev) => {
                                     if (prev.partnerChoice !== null) {
                                         return prev;
                                     }
                                     const bothPicked = prev.myChoice !== null;
                                     const isMatch =
                                         bothPicked &&
                                         prev.myChoice === partnerPick;
                                     if (bothPicked) {
                                         playSfx(
                                             isMatch
                                                 ? chikataSfx.win
                                                 : chikataSfx.draw,
                                         );
                                     }
                                     return {
                                         ...prev,
                                         partnerChoice: partnerPick,
                                         matches: isMatch
                                             ? prev.matches + 1
                                             : prev.matches,
                                         finished:
                                             bothPicked && prev.round >= 5,
                                     };
                                 });
                             } else if (
                                 action === 'next_round' &&
                                 typeof event.payload.cell === 'number'
                             ) {
                                 const nextIdx =
                                     event.payload.cell % TOT_PAIRS.length;
                                 const targetRound =
                                     typeof event.payload.round === 'number'
                                         ? Math.min(5, Math.max(1, event.payload.round))
                                         : null;
                                 setActiveGame('tot');
                                 updateTot((prev) => ({
                                     ...prev,
                                     pairIndex: nextIdx,
                                     round:
                                         targetRound ??
                                         Math.min(5, prev.round + 1),
                                     myChoice: null,
                                     partnerChoice: null,
                                     finished: false,
                                 }));
                             } else if (
                                 action === 'reset' &&
                                 typeof event.payload.cell === 'number'
                             ) {
                                 const nextIdx =
                                     event.payload.cell % TOT_PAIRS.length;
                                 setActiveGame('tot');
                                 updateTot(() => ({
                                     pairIndex: nextIdx,
                                     round: 1,
                                     matches: 0,
                                     myChoice: null,
                                     partnerChoice: null,
                                     finished: false,
                                 }));
                             }
                         } else if (gameKind === 'c4') {
                             if (
                                 action === 'move' &&
                                 typeof event.payload.cell === 'number'
                             ) {
                                 const col = event.payload.cell;
                                 setActiveGame('c4');
                                 updateRps((prev) => ({
                                     ...prev,
                                     hasChallenge: !prev.isOpen,
                                 }));
                                 updateC4((prev) => {
                                     const partnerDisc: Connect4Disc =
                                         prev.myDisc === 'R' ? 'Y' : 'R';
                                     if (
                                         prev.winner !== null ||
                                         prev.turn !== partnerDisc
                                     ) {
                                         return prev;
                                     }
                                     const dropped = dropConnect4Disc(
                                         prev.board,
                                         col,
                                         partnerDisc,
                                     );
                                     if (!dropped) {
                                         return prev;
                                     }
                                     const winner = checkConnect4Winner(
                                         dropped.board,
                                     );
                                     if (winner === partnerDisc) {
                                         playSfx(chikataSfx.lose);
                                     } else if (winner === 'draw') {
                                         playSfx(chikataSfx.draw);
                                     } else {
                                         playSfx(chikataSfx.message);
                                     }
                                     return {
                                         ...prev,
                                         board: dropped.board,
                                         turn: prev.myDisc,
                                         winner,
                                         lastIndex: dropped.index,
                                         partnerScore:
                                             winner === partnerDisc
                                                 ? prev.partnerScore + 1
                                                 : prev.partnerScore,
                                     };
                                 });
                             } else if (action === 'reset') {
                                 setActiveGame('c4');
                                 updateC4((prev) => ({
                                     ...prev,
                                     board: createEmptyConnect4Board(),
                                     myDisc: prev.myDisc === 'R' ? 'Y' : 'R',
                                     turn: 'R',
                                     winner: null,
                                     lastIndex: null,
                                 }));
                             }
                         } else if (gameKind === 'wyr') {
                             if (
                                 action === 'pick' &&
                                 (event.payload.choice === 'a' ||
                                     event.payload.choice === 'b')
                             ) {
                                 const partnerPick = event.payload.choice;
                                 setActiveGame('wyr');
                                 updateRps((prev) => ({
                                     ...prev,
                                     hasChallenge: !prev.isOpen,
                                 }));
                                 updateWyr((prev) => {
                                     if (prev.myChoice !== null) {
                                         playSfx(
                                             prev.myChoice === partnerPick
                                                 ? chikataSfx.win
                                                 : chikataSfx.draw,
                                         );
                                     }
                                     return {
                                         ...prev,
                                         partnerChoice: partnerPick,
                                     };
                                 });
                             } else if (
                                 action === 'next_round' &&
                                 typeof event.payload.cell === 'number'
                             ) {
                                 const nextIdx =
                                     event.payload.cell % WYR_QUESTIONS.length;
                                 seenWyrRef.current.add(nextIdx);
                                 setActiveGame('wyr');
                                 updateWyr(() => ({
                                     questionIndex: nextIdx,
                                     myChoice: null,
                                     partnerChoice: null,
                                 }));
                             }
                         } else if (gameKind === 'flag') {
                             if (
                                 action === 'pick' &&
                                 (event.payload.choice === 'red' ||
                                     event.payload.choice === 'green')
                             ) {
                                 const partnerPick = event.payload.choice;
                                 setActiveGame('flag');
                                 updateRps((prev) => ({
                                     ...prev,
                                     hasChallenge: !prev.isOpen,
                                 }));
                                 updateFlag((prev) => {
                                     if (prev.partnerChoice !== null) {
                                         return prev;
                                     }
                                     const bothDone = prev.myChoice !== null;
                                     const matched =
                                         bothDone &&
                                         prev.myChoice === partnerPick;
                                     if (bothDone) {
                                         playSfx(
                                             matched
                                                 ? chikataSfx.win
                                                 : chikataSfx.draw,
                                         );
                                     }
                                     return {
                                         ...prev,
                                         partnerChoice: partnerPick,
                                         matches:
                                             prev.matches + (matched ? 1 : 0),
                                         rounds: prev.rounds + (bothDone ? 1 : 0),
                                     };
                                 });
                             } else if (
                                 action === 'next_round' &&
                                 typeof event.payload.cell === 'number'
                             ) {
                                 const nextIdx =
                                     event.payload.cell % FLAG_SCENARIOS.length;
                                 seenFlagRef.current.add(nextIdx);
                                 setActiveGame('flag');
                                 updateFlag((prev) => ({
                                     ...prev,
                                     scenarioIndex: nextIdx,
                                     myChoice: null,
                                     partnerChoice: null,
                                 }));
                             }
                         } else if (gameKind === 'mem') {
                             if (
                                 action === 'move' &&
                                 typeof event.payload.cell === 'number'
                             ) {
                                 const cardIdx = event.payload.cell;
                                 setActiveGame('mem');
                                 updateRps((prev) => ({
                                     ...prev,
                                     hasChallenge: !prev.isOpen,
                                 }));
                                 updateMem((prev) => {
                                     if (
                                         prev.myTurn ||
                                         prev.winner !== null ||
                                         cardIdx < 0 ||
                                         cardIdx >= prev.cards.length ||
                                         prev.matched.includes(cardIdx) ||
                                         prev.flipped.includes(cardIdx) ||
                                         prev.flipped.length >= 2
                                     ) {
                                         return prev;
                                     }
                                     const nextFlipped = [
                                         ...prev.flipped,
                                         cardIdx,
                                     ];
                                     if (nextFlipped.length === 1) {
                                         playSfx(chikataSfx.message);
                                         return {
                                             ...prev,
                                             flipped: nextFlipped,
                                         };
                                     }
                                     const [a, b] = nextFlipped;
                                     if (prev.cards[a] === prev.cards[b]) {
                                         const nextMatched = [
                                             ...prev.matched,
                                             a,
                                             b,
                                         ];
                                         const nextPartnerScore =
                                             prev.partnerScore + 1;
                                         const done =
                                             nextMatched.length ===
                                             prev.cards.length;
                                         const winner = done
                                             ? prev.myScore > nextPartnerScore
                                                 ? 'self'
                                                 : nextPartnerScore >
                                                     prev.myScore
                                                   ? 'partner'
                                                   : 'draw'
                                             : null;
                                         playSfx(
                                             winner === 'partner'
                                                 ? chikataSfx.lose
                                                 : chikataSfx.message,
                                         );
                                         return {
                                             ...prev,
                                             flipped: [],
                                             matched: nextMatched,
                                             partnerScore: nextPartnerScore,
                                             winner,
                                         };
                                     }
                                     if (memFlipTimerRef.current !== null) {
                                         window.clearTimeout(
                                             memFlipTimerRef.current,
                                         );
                                     }
                                     memFlipTimerRef.current =
                                         window.setTimeout(() => {
                                             memFlipTimerRef.current = null;
                                             updateMem((curr) => ({
                                                 ...curr,
                                                 flipped: [],
                                                 myTurn: true,
                                             }));
                                         }, 850);
                                     return {
                                         ...prev,
                                         flipped: nextFlipped,
                                     };
                                 });
                             } else if (
                                 action === 'reset' &&
                                 typeof event.payload.prompt === 'string'
                             ) {
                                 const parsed = event.payload.prompt
                                     .split(',')
                                     .map((n) => Number.parseInt(n, 10))
                                     .filter((n) => !Number.isNaN(n));
                                 if (parsed.length === 16) {
                                     if (memFlipTimerRef.current !== null) {
                                         window.clearTimeout(
                                             memFlipTimerRef.current,
                                         );
                                         memFlipTimerRef.current = null;
                                     }
                                     setActiveGame('mem');
                                     updateMem((prev) => ({
                                         cards: parsed,
                                         flipped: [],
                                         matched: [],
                                         myTurn: !prev.myTurn,
                                         myScore: 0,
                                         partnerScore: 0,
                                         winner: null,
                                     }));
                                 }
                             }
                         } else {
                            const incomingRound =
                                typeof event.payload.round === 'number'
                                    ? event.payload.round
                                    : 1;

                            if (action === 'pick') {
                                const choice = event.payload.choice;
                                if (
                                    choice === 'rock' ||
                                    choice === 'paper' ||
                                    choice === 'scissors'
                                ) {
                                    setActiveGame('rps');
                                    updateRps((prev) => {
                                        const nextRound = Math.max(
                                            prev.round,
                                            incomingRound,
                                        );
                                        const resetRound =
                                            nextRound > prev.round;
                                        const myChoice = resetRound
                                            ? null
                                            : prev.myChoice;

                                        let myScore = prev.myScore;
                                        let partnerScore = prev.partnerScore;

                                        if (myChoice && !prev.partnerChoice) {
                                            const outcome = resolveRpsOutcome(
                                                myChoice,
                                                choice,
                                            );
                                            if (outcome === 'win') {
                                                myScore += 1;
                                                playSfx(chikataSfx.win);
                                            } else if (outcome === 'lose') {
                                                partnerScore += 1;
                                                playSfx(chikataSfx.lose);
                                            } else {
                                                playSfx(chikataSfx.draw);
                                            }
                                        }

                                        return {
                                            ...prev,
                                            hasChallenge: !prev.isOpen,
                                            round: nextRound,
                                            myChoice,
                                            partnerChoice: choice,
                                            myScore,
                                            partnerScore,
                                        };
                                    });
                                }
                            } else if (action === 'next_round') {
                                setActiveGame('rps');
                                updateRps((prev) => ({
                                    ...prev,
                                    round: Math.max(
                                        prev.round + 1,
                                        incomingRound,
                                    ),
                                    myChoice: null,
                                    partnerChoice: null,
                                    hasChallenge: !prev.isOpen,
                                }));
                            }
                        }
                    } else if (event.type === 'typing') {
                        setPartnerTyping(true);
                        if (typingTimeoutRef.current !== null) {
                            window.clearTimeout(typingTimeoutRef.current);
                        }
                        typingTimeoutRef.current = window.setTimeout(() => {
                            typingTimeoutRef.current = null;
                            setPartnerTyping(false);
                        }, 2500);
                    } else if (event.type === 'media' && event.payload) {
                        if (typeof event.payload.camera_off === 'boolean') {
                            setPartnerCameraOff(event.payload.camera_off);
                        }
                    }
                } catch (err) {
                    console.error('WebRTC signaling error:', err);
                    setConnectionDetail(
                        err instanceof Error
                            ? `Signal error: ${err.message}`
                            : 'Signal error, retrying...',
                    );
                }
            };

            const attachDataChannel = (channel: RTCDataChannel) => {
                dataChannelRef.current = channel;
                channel.onopen = () => {
                    if (roomIdRef.current === roomId && isCameraOffRef.current) {
                        void sendSignal(roomId, 'media', {
                            camera_off: true,
                        }).catch(() => {});
                    }
                };
                channel.onmessage = (msgEvent) => {
                    try {
                        const parsed = JSON.parse(
                            String(msgEvent.data),
                        ) as SignalEvent;
                        void handleIncomingSignal(parsed);
                    } catch {
                        // Ignore malformed P2P data
                    }
                };
            };

            if (initiator) {
                attachDataChannel(
                    pc.createDataChannel('chikata-data', { ordered: true }),
                );
            } else {
                pc.ondatachannel = (event) => {
                    attachDataChannel(event.channel);
                };
            }

            const stream = localStreamRef.current;
            if (stream) {
                stream.getTracks().forEach((track) => {
                    const sender = pc.addTrack(track, stream);
                    // Cap video bitrate to 900 kbps so mobile data (Smart/Globe/DITO) stays smooth & never freezes
                    if (track.kind === 'video') {
                        try {
                            const params = sender.getParameters();
                            if (!params.encodings || params.encodings.length === 0) {
                                params.encodings = [{}];
                            }
                            params.encodings[0].maxBitrate = 900_000;
                            void sender.setParameters(params).catch(() => {});
                        } catch {
                            // Ignore browsers that restrict setParameters before negotiation
                        }
                    }
                });
            }

            const incomingStream = new MediaStream();
            const handlePeerConnected = () => {
                if (roomIdRef.current !== roomId) {
                    return;
                }
                if (disconnectGraceTimerRef.current !== null) {
                    window.clearTimeout(disconnectGraceTimerRef.current);
                    disconnectGraceTimerRef.current = null;
                }
                if (handshakeRetryTimerRef.current !== null) {
                    window.clearInterval(handshakeRetryTimerRef.current);
                    handshakeRetryTimerRef.current = null;
                }
                if (iceRestartTimerRef.current !== null) {
                    window.clearTimeout(iceRestartTimerRef.current);
                    iceRestartTimerRef.current = null;
                }
                setStatus((prev) => {
                    if (prev !== 'connected') {
                        playSfx(chikataSfx.match);
                    }
                    return 'connected';
                });
            };

            const triggerIceRestart = () => {
                if (
                    roomIdRef.current !== roomId ||
                    !isInitiatorRef.current ||
                    iceRestartCountRef.current >= 2
                ) {
                    return;
                }
                const activePc = peerConnectionRef.current;
                if (
                    !activePc ||
                    activePc.signalingState !== 'stable' ||
                    activePc.iceConnectionState === 'connected' ||
                    activePc.iceConnectionState === 'completed'
                ) {
                    return;
                }
                iceRestartCountRef.current += 1;
                setConnectionDetail('Reconnecting video...');
                void activePc
                    .createOffer({ iceRestart: true })
                    .then(async (offer) => {
                        if (roomIdRef.current !== roomId) {
                            return;
                        }
                        await activePc.setLocalDescription(offer);
                        await sendSignal(roomId, 'offer', {
                            type: offer.type,
                            sdp: offer.sdp,
                        });
                    })
                    .catch(() => {});
            };

            pc.ontrack = (event) => {
                const tracks = event.streams[0]
                    ? event.streams[0].getTracks()
                    : event.track
                      ? [event.track]
                      : [];
                let changed = false;
                for (const track of tracks) {
                    if (
                        !incomingStream
                            .getTracks()
                            .some((existing) => existing.id === track.id)
                    ) {
                        incomingStream.addTrack(track);
                        changed = true;
                    }
                }
                if (changed || incomingStream.getTracks().length > 0) {
                    setRemoteStream(new MediaStream(incomingStream.getTracks()));
                }
                if (
                    pc.iceConnectionState === 'connected' ||
                    pc.iceConnectionState === 'completed' ||
                    pc.connectionState === 'connected'
                ) {
                    handlePeerConnected();
                }
            };

            const flushOutgoingIce = () => {
                if (outgoingIceTimerRef.current !== null) {
                    window.clearTimeout(outgoingIceTimerRef.current);
                    outgoingIceTimerRef.current = null;
                }
                const batch = outgoingIceBatchRef.current;
                outgoingIceBatchRef.current = [];
                if (batch.length === 0 || roomIdRef.current !== roomId) {
                    return;
                }
                void sendSignal(roomId, 'ice-batch', {
                    candidates: batch,
                }).catch(() => {});
            };

            pc.onicecandidate = (event) => {
                if (
                    event.candidate &&
                    event.candidate.candidate !== '' &&
                    roomIdRef.current === roomId
                ) {
                    const serialized =
                        event.candidate.toJSON() as Record<string, unknown>;
                    gatheredIceRef.current.push(serialized);

                    // Only stream trickle ICE once partner is subscribed in the room
                    // (otherwise replayGatheredIce() sends the full list as soon as they arrive)
                    if (partnerReadyRef.current) {
                        outgoingIceBatchRef.current.push(serialized);
                        if (outgoingIceBatchRef.current.length >= 10) {
                            flushOutgoingIce();
                        } else if (outgoingIceTimerRef.current === null) {
                            outgoingIceTimerRef.current = window.setTimeout(
                                flushOutgoingIce,
                                60,
                            );
                        }
                    }
                } else if (!event.candidate && partnerReadyRef.current) {
                    flushOutgoingIce();
                }
            };

            // Pre-create the offer immediately for initiator so ICE gathering runs in parallel with Pusher subscription
            const prebuiltOfferPromise: Promise<RTCSessionDescriptionInit | null> =
                initiator
                    ? pc
                          .createOffer()
                          .then(async (offer) => {
                              if (roomIdRef.current !== roomId) {
                                  return null;
                              }
                              await pc.setLocalDescription(offer);
                              return offer;
                          })
                          .catch(() => null)
                    : Promise.resolve(null);

            pc.oniceconnectionstatechange = () => {
                if (roomIdRef.current !== roomId) {
                    return;
                }
                if (pc.iceConnectionState === 'checking') {
                    setConnectionDetail('Connecting video...');
                    if (
                        isInitiatorRef.current &&
                        iceRestartTimerRef.current === null
                    ) {
                        iceRestartTimerRef.current = window.setTimeout(() => {
                            iceRestartTimerRef.current = null;
                            triggerIceRestart();
                        }, 7000);
                    }
                } else if (
                    pc.iceConnectionState === 'connected' ||
                    pc.iceConnectionState === 'completed'
                ) {
                    handlePeerConnected();
                } else if (pc.iceConnectionState === 'failed') {
                    if (
                        isInitiatorRef.current &&
                        iceRestartCountRef.current < 2
                    ) {
                        triggerIceRestart();
                    } else {
                        setConnectionDetail(
                            'Network blocked P2P video (tap Next to retry).',
                        );
                    }
                }
            };

            pc.onconnectionstatechange = () => {
                if (roomIdRef.current !== roomId) {
                    return;
                }

                if (pc.connectionState === 'connected') {
                    handlePeerConnected();
                } else if (pc.connectionState === 'disconnected') {
                    // 4500ms grace period for mobile Wi-Fi/4G/5G blips + auto ICE restart before disconnecting
                    if (disconnectGraceTimerRef.current === null) {
                        disconnectGraceTimerRef.current = window.setTimeout(() => {
                            disconnectGraceTimerRef.current = null;
                            const activePc = peerConnectionRef.current;
                            if (
                                roomIdRef.current !== roomId ||
                                !activePc ||
                                activePc.connectionState === 'connected'
                            ) {
                                return;
                            }
                            if (
                                isInitiatorRef.current &&
                                iceRestartCountRef.current < 2
                            ) {
                                triggerIceRestart();
                            } else {
                                setStatus('disconnected');
                            }
                        }, 4500);
                    }
                } else if (pc.connectionState === 'failed') {
                    if (
                        isInitiatorRef.current &&
                        iceRestartCountRef.current < 2
                    ) {
                        triggerIceRestart();
                    } else {
                        setStatus('disconnected');
                    }
                } else if (pc.connectionState === 'closed') {
                    setStatus('disconnected');
                }
            };

            const echo = echoRef.current;
            if (!echo) {
                return;
            }

            const roomChannel = echo.private(`chikata.room.${roomId}`);

            roomChannel.listen('.webrtc.signal', (event: SignalEvent) => {
                void handleIncomingSignal(event);
            });

            roomChannel.listen('.chat.message', (event: ChatBroadcastEvent) => {
                if (roomIdRef.current !== roomId) {
                    return;
                }

                const isSelf = event.sender_id === peerIdRef.current;
                if (!isSelf) {
                    setPartnerTyping(false);
                    playSfx(chikataSfx.message);
                }

                setMessages((prev) => {
                    if (prev.some((item) => item.id === event.id)) {
                        return prev;
                    }

                    return [
                        ...prev,
                        {
                            id: event.id,
                            sender: isSelf ? 'self' : 'partner',
                            nickname: event.nickname,
                            text: event.message,
                            sentAt: event.sent_at,
                        },
                    ];
                });
            });

            roomChannel.listen(
                '.peer.disconnected',
                (event: PeerDisconnectedEvent) => {
                    if (
                        event.peer_id === peerIdRef.current ||
                        roomIdRef.current !== roomId
                    ) {
                        return;
                    }

                    teardownPeerConnection();
                    leaveRoomChannel();
                    playSfx(chikataSfx.disconnect);
                    setStatus('disconnected');
                    setMessages((prev) => [
                        ...prev,
                        createSystemMessage('Stranger disconnected.'),
                    ]);
                },
            );

            roomChannel.subscribed(() => {
                if (roomIdRef.current !== roomId) {
                    return;
                }

                // Initiator sends prebuilt offer right away (cuts a full round-trip); responder signals ready
                if (isInitiatorRef.current) {
                    void (async () => {
                        const activePc = peerConnectionRef.current;
                        if (
                            !activePc ||
                            roomIdRef.current !== roomId ||
                            activePc.remoteDescription ||
                            offerSentRef.current
                        ) {
                            return;
                        }
                        offerSentRef.current = true;
                        setConnectionDetail('Sending video offer...');
                        const prebuilt = await prebuiltOfferPromise;
                        const offer = prebuilt ?? activePc.localDescription;
                        if (offer && roomIdRef.current === roomId) {
                            await sendSignal(roomId, 'offer', {
                                type: offer.type,
                                sdp: offer.sdp,
                            }).catch(() => {});
                            setConnectionDetail(
                                'Offer sent, waiting for answer...',
                            );
                        }
                    })();
                } else {
                    void sendSignal(roomId, 'ready').catch(() => {});
                }

                // Retry handshake every 1500ms until remote SDP arrives (fast self-heal, low server load)
                handshakeRetryTimerRef.current = window.setInterval(() => {
                    const activePc = peerConnectionRef.current;
                    if (
                        roomIdRef.current !== roomId ||
                        !activePc ||
                        activePc.remoteDescription
                    ) {
                        if (handshakeRetryTimerRef.current !== null) {
                            window.clearInterval(
                                handshakeRetryTimerRef.current,
                            );
                            handshakeRetryTimerRef.current = null;
                        }
                        return;
                    }

                    if (isInitiatorRef.current && activePc.localDescription) {
                        void sendSignal(roomId, 'offer', {
                            type: activePc.localDescription.type,
                            sdp: activePc.localDescription.sdp,
                        }).catch(() => {});
                    } else {
                        void sendSignal(roomId, 'ready').catch(() => {});
                    }
                }, 1500);
            });
        },
        [flushPendingIceCandidates, leaveRoomChannel, sendSignal, teardownPeerConnection],
    );

    const ensurePeerSession = useCallback(async () => {
        if (peerIdRef.current && peerTokenRef.current && echoRef.current) {
            return;
        }

        // Fetch session and live STUN/TURN servers in parallel for faster startup
        const [session, iceRes] = await Promise.all([
            chikataPost<SessionResponse>(registerRoute.url(), {}),
            fetch(iceServersRoute.url(), {
                credentials: 'same-origin',
                headers: { Accept: 'application/json' },
            }).catch(() => null),
        ]);

        if (iceRes?.ok) {
            try {
                const iceData = (await iceRes.json()) as {
                    iceServers?: RTCIceServer[];
                    relayOnly?: boolean;
                };
                if (
                    Array.isArray(iceData.iceServers) &&
                    iceData.iceServers.length > 0
                ) {
                    rtcConfigRef.current = {
                        iceServers: iceData.iceServers,
                        iceTransportPolicy: iceData.relayOnly ? 'relay' : 'all',
                    };
                }
            } catch {
                // Keep default STUN servers
            }
        }

        peerIdRef.current = session.peer_id;
        peerTokenRef.current = session.peer_token;

        const echo = createChikataEcho(
            session.peer_id,
            session.peer_token,
            broadcastConfig,
        );
        echoRef.current = echo;

        await new Promise<void>((resolve, reject) => {
            const timeout = window.setTimeout(() => {
                reject(
                    new Error(
                        'Could not connect to Laravel Reverb. Make sure `php artisan reverb:start` is running.',
                    ),
                );
            }, 8000);

            const peerChannel = echo.private(`chikata.peer.${session.peer_id}`);

            peerChannel.listen('.match.found', (event: MatchFoundEvent) => {
                enterRoom(
                    event.room_id,
                    event.initiator,
                    event.partner,
                    event.shared_interests ?? [],
                );
            });

            peerChannel.subscribed(() => {
                window.clearTimeout(timeout);
                resolve();
            });

            peerChannel.error((error: unknown) => {
                window.clearTimeout(timeout);
                console.error('Reverb channel auth error:', error);
                reject(
                    new Error(
                        'WebSocket channel authorization failed. Please refresh and try again.',
                    ),
                );
            });
        });
    }, [broadcastConfig, enterRoom]);

    const joinQueue = useCallback(async () => {
        if (!peerIdRef.current || !peerTokenRef.current) {
            return;
        }

        setPartner(null);
        setSharedInterests([]);
        setMessages([]);
        setStatus('searching');

        const result = await chikataPost<JoinResponse>(joinRoute.url(), {
            peer_id: peerIdRef.current,
            peer_token: peerTokenRef.current,
            nickname: profileRef.current.nickname || null,
            gender: profileRef.current.gender,
            prefer: profileRef.current.prefer,
            interests: profileRef.current.interests,
        });

        if (result.status === 'matched' && result.room_id && result.partner) {
            enterRoom(
                result.room_id,
                Boolean(result.initiator),
                result.partner,
                result.shared_interests ?? [],
            );
        }
    }, [broadcastConfig, enterRoom]);

    const startChat = useCallback(
        async (profile: StartChatProfile) => {
            setMediaError(null);
            profileRef.current = {
                nickname: profile.nickname.trim(),
                interests: profile.interests,
                gender: profile.gender,
                prefer: profile.prefer,
            };

            if (!navigator.mediaDevices?.getUserMedia) {
                setMediaError(
                    'Camera access requires a secure context (localhost or HTTPS in Laravel Herd).',
                );
                return;
            }

            try {
                setStatus('requesting_media');

                let stream = localStreamRef.current;
                if (!stream) {
                    try {
                        stream = await navigator.mediaDevices.getUserMedia({
                            video: {
                                facingMode: 'user',
                                width: { ideal: 960 },
                                height: { ideal: 720 },
                                frameRate: { ideal: 24 },
                            },
                            audio: {
                                echoCancellation: true,
                                noiseSuppression: true,
                                autoGainControl: true,
                            },
                        });
                    } catch {
                        // iOS Safari / older mobile fallback without resolution constraints
                        stream = await navigator.mediaDevices.getUserMedia({
                            video: { facingMode: 'user' },
                            audio: true,
                        });
                    }

                    // Ensure hardware zoom is set to widest possible field-of-view if supported
                    const videoTrack = stream.getVideoTracks()[0];
                    if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
                        const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
                            zoom?: { min?: number };
                        };
                        if (typeof caps.zoom?.min === 'number') {
                            void videoTrack
                                .applyConstraints({
                                    advanced: [{ zoom: caps.zoom.min } as MediaTrackConstraintSet],
                                })
                                .catch(() => {});
                        }
                    }

                    localStreamRef.current = stream;
                    setLocalStream(stream);
                    setIsMuted(false);
                    setIsCameraOff(false);
                }

                await ensurePeerSession();
                setPartner(null);
                setSharedInterests([]);
                setMessages([]);
                setStatus('ready');
            } catch (err) {
                if (localStreamRef.current && status === 'idle') {
                    localStreamRef.current
                        .getTracks()
                        .forEach((track) => track.stop());
                    localStreamRef.current = null;
                    setLocalStream(null);
                }

                const message =
                    err instanceof DOMException && err.name === 'NotAllowedError'
                        ? 'Please allow camera and microphone permissions para makapag-video chat!'
                        : err instanceof DOMException &&
                            err.name === 'NotFoundError'
                          ? 'Walang nahanap na camera o microphone sa device mo.'
                          : err instanceof Error
                            ? err.message
                            : 'Failed to start video chat. Please try again.';

                setMediaError(message);
                setStatus('idle');
            }
        },
        [ensurePeerSession, joinQueue, status],
    );

    const findMatch = useCallback(async () => {
        if (skipLockRef.current) {
            return;
        }
        skipLockRef.current = true;

        try {
            setMediaError(null);
            await ensurePeerSession();
            await joinQueue();
        } catch (err) {
            setMediaError(
                err instanceof Error
                    ? err.message
                    : 'Could not start searching.',
            );
            setStatus('ready');
        } finally {
            skipLockRef.current = false;
        }
    }, [ensurePeerSession, joinQueue]);

    const nextMatch = useCallback(async () => {
        if (skipLockRef.current) {
            return;
        }
        skipLockRef.current = true;

        try {
            const previousRoomId = roomIdRef.current;
            teardownPeerConnection();
            leaveRoomChannel();

            if (peerIdRef.current && peerTokenRef.current && previousRoomId) {
                await chikataPost(leaveRoute.url(), {
                    peer_id: peerIdRef.current,
                    peer_token: peerTokenRef.current,
                    room_id: previousRoomId,
                    reason: 'skipped',
                }).catch(() => {});
            }

            await ensurePeerSession();
            await joinQueue();
        } catch (err) {
            setMediaError(
                err instanceof Error
                    ? err.message
                    : 'Could not search for next match.',
            );
            setStatus('disconnected');
        } finally {
            skipLockRef.current = false;
        }
    }, [ensurePeerSession, joinQueue, leaveRoomChannel, teardownPeerConnection]);

    const pauseChat = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        const activePeerId = peerIdRef.current;
        const activePeerToken = peerTokenRef.current;

        teardownPeerConnection();
        leaveRoomChannel();

        if (activePeerId && activePeerToken) {
            await chikataPost(leaveRoute.url(), {
                peer_id: activePeerId,
                peer_token: activePeerToken,
                room_id: activeRoomId,
                reason: 'left',
            }).catch(() => {});
        }

        setPartner(null);
        setSharedInterests([]);
        setMessages([]);
        setStatus('ready');
    }, [leaveRoomChannel, teardownPeerConnection]);

    const stopChat = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        const activePeerId = peerIdRef.current;
        const activePeerToken = peerTokenRef.current;

        teardownPeerConnection();
        leaveRoomChannel();

        if (activePeerId && activePeerToken) {
            await chikataPost(leaveRoute.url(), {
                peer_id: activePeerId,
                peer_token: activePeerToken,
                room_id: activeRoomId,
                reason: 'left',
            }).catch(() => {});
        }

        if (echoRef.current) {
            if (activePeerId) {
                echoRef.current.leave(`chikata.peer.${activePeerId}`);
            }
            echoRef.current.disconnect();
            echoRef.current = null;
        }

        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => track.stop());
            localStreamRef.current = null;
            setLocalStream(null);
        }

        peerIdRef.current = null;
        peerTokenRef.current = null;
        setPartner(null);
        setSharedInterests([]);
        setMessages([]);
        setIsMuted(false);
        isCameraOffRef.current = false;
        setIsCameraOff(false);
        setPartnerCameraOff(false);
        setStatus('idle');
    }, [leaveRoomChannel, teardownPeerConnection]);

    const toggleMute = useCallback(() => {
        const stream = localStreamRef.current;
        if (!stream) {
            return;
        }

        const nextMuted = !isMuted;
        stream.getAudioTracks().forEach((track) => {
            track.enabled = !nextMuted;
        });
        setIsMuted(nextMuted);
    }, [isMuted]);

    const toggleCamera = useCallback(() => {
        const stream = localStreamRef.current;
        if (!stream) {
            return;
        }

        const nextOff = !isCameraOff;
        stream.getVideoTracks().forEach((track) => {
            track.enabled = !nextOff;
        });
        isCameraOffRef.current = nextOff;
        setIsCameraOff(nextOff);

        if (roomIdRef.current) {
            void sendSignal(roomIdRef.current, 'media', {
                camera_off: nextOff,
            }).catch(() => {});
        }
    }, [isCameraOff, sendSignal]);

    const sendChatMessage = useCallback(async (text: string) => {
        const trimmed = text.trim();
        if (
            !trimmed ||
            !peerIdRef.current ||
            !peerTokenRef.current ||
            !roomIdRef.current
        ) {
            return;
        }

        await chikataPost(messageRoute.url(), {
            peer_id: peerIdRef.current,
            peer_token: peerTokenRef.current,
            room_id: roomIdRef.current,
            message: trimmed,
        });
    }, []);

    const toggleRps = useCallback(() => {
        const nextOpen = !rpsRef.current.isOpen;
        if (!nextOpen && isGamesExpandedRef.current) {
            isGamesExpandedRef.current = false;
            setIsGamesExpanded(false);
            if (roomIdRef.current) {
                void sendSignal(roomIdRef.current, 'game', {
                    action: 'collapse',
                }).catch(() => {});
            }
        }
        updateRps((prev) => ({
            ...prev,
            isOpen: nextOpen,
            hasChallenge: false,
        }));
    }, [sendSignal, updateRps]);

    const toggleGamesExpanded = useCallback(() => {
        const nextExpanded = !isGamesExpandedRef.current;
        isGamesExpandedRef.current = nextExpanded;
        setIsGamesExpanded(nextExpanded);

        if (nextExpanded && !rpsRef.current.isOpen) {
            updateRps((prev) => ({
                ...prev,
                isOpen: true,
                hasChallenge: false,
            }));
        }

        if (roomIdRef.current) {
            void sendSignal(roomIdRef.current, 'game', {
                game: activeGameRef.current,
                action: nextExpanded ? 'expand' : 'collapse',
            }).catch(() => {});
        }
    }, [sendSignal, updateRps]);

    const pickRps = useCallback(
        async (choice: RpsChoice) => {
            const activeRoomId = roomIdRef.current;
            const current = rpsRef.current;
            if (!activeRoomId || current.myChoice !== null) {
                return;
            }

            const targetRound = current.round;

            updateRps((prev) => {
                let myScore = prev.myScore;
                let partnerScore = prev.partnerScore;

                if (prev.partnerChoice) {
                    const outcome = resolveRpsOutcome(
                        choice,
                        prev.partnerChoice,
                    );
                    if (outcome === 'win') {
                        myScore += 1;
                        playSfx(chikataSfx.win);
                    } else if (outcome === 'lose') {
                        partnerScore += 1;
                        playSfx(chikataSfx.lose);
                    } else {
                        playSfx(chikataSfx.draw);
                    }
                }

                return {
                    ...prev,
                    isOpen: true,
                    hasChallenge: false,
                    myChoice: choice,
                    myScore,
                    partnerScore,
                };
            });

            await sendSignal(activeRoomId, 'game', {
                game: 'rps',
                action: 'pick',
                round: targetRound,
                choice,
            });
        },
        [playSfx, sendSignal, updateRps],
    );

    const nextRpsRound = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        if (!activeRoomId) {
            return;
        }

        const upcomingRound = rpsRef.current.round + 1;
        updateRps((prev) => ({
            ...prev,
            round: upcomingRound,
            myChoice: null,
            partnerChoice: null,
            hasChallenge: false,
        }));

        await sendSignal(activeRoomId, 'game', {
            game: 'rps',
            action: 'next_round',
            round: upcomingRound,
        });
    }, [sendSignal, updateRps]);

    const selectGame = useCallback(
        async (game: GameType) => {
            setActiveGame(game);
            const activeRoomId = roomIdRef.current;
            if (activeRoomId) {
                if (
                    !trackedRoomGamesRef.current.has(game) &&
                    peerIdRef.current &&
                    peerTokenRef.current
                ) {
                    trackedRoomGamesRef.current.add(game);
                    void chikataPost(trackGameRoute.url(), {
                        peer_id: peerIdRef.current,
                        peer_token: peerTokenRef.current,
                        room_id: activeRoomId,
                        game,
                    }).catch(() => {});
                }
                await sendSignal(activeRoomId, 'game', {
                    game,
                    action: 'switch',
                }).catch(() => {});
            }
        },
        [sendSignal],
    );

    const playTttMove = useCallback(
        async (cellIdx: number) => {
            const activeRoomId = roomIdRef.current;
            const current = tttRef.current;
            if (
                !activeRoomId ||
                current.winner !== null ||
                current.turn !== current.myMark ||
                current.board[cellIdx] !== null
            ) {
                return;
            }

            updateTtt((prev) => {
                const nextBoard = [...prev.board];
                nextBoard[cellIdx] = prev.myMark;
                const winner = checkTttWinner(nextBoard);
                const partnerMark: TttMark = prev.myMark === 'X' ? 'O' : 'X';

                if (winner === prev.myMark) {
                    playSfx(chikataSfx.win);
                } else if (winner === 'draw') {
                    playSfx(chikataSfx.draw);
                }

                return {
                    ...prev,
                    board: nextBoard,
                    turn: partnerMark,
                    winner,
                    myScore:
                        winner === prev.myMark
                            ? prev.myScore + 1
                            : prev.myScore,
                };
            });

            await sendSignal(activeRoomId, 'game', {
                game: 'ttt',
                action: 'move',
                cell: cellIdx,
            });
        },
        [playSfx, sendSignal, updateTtt],
    );

    const resetTtt = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        updateTtt((prev) => ({
            ...prev,
            board: Array<TttMark | null>(9).fill(null),
            myMark: prev.myMark === 'X' ? 'O' : 'X',
            turn: 'X',
            winner: null,
        }));

        if (activeRoomId) {
            await sendSignal(activeRoomId, 'game', {
                game: 'ttt',
                action: 'reset',
            });
        }
    }, [sendSignal, updateTtt]);

    const drawTruthOrDare = useCallback(
        async (mode: 'truth' | 'dare', prompt: string) => {
            const activeRoomId = roomIdRef.current;
            if (!activeRoomId) {
                return;
            }

            const now = Date.now();
            const recent = todClicksRef.current.filter(
                (ts) => now - ts < 3000,
            );
            recent.push(now);
            todClicksRef.current = recent;

            // 3 rapid clicks triggers a 10-second cooldown on BOTH sides
            if (recent.length >= 3) {
                todClicksRef.current = [];
                setTod((prev) => ({
                    ...prev,
                    cooldownUntil: now + 10000,
                }));

                await sendSignal(activeRoomId, 'game', {
                    game: 'tod',
                    action: 'cooldown',
                    round: 10,
                }).catch(() => {});

                return;
            }

            setTod((prev) => ({
                mode,
                prompt,
                pickedBy: 'self',
                cooldownUntil: prev.cooldownUntil,
            }));
            playSfx(chikataSfx.message);

            await sendSignal(activeRoomId, 'game', {
                game: 'tod',
                action: 'draw',
                choice: mode,
                prompt,
            });
        },
        [playSfx, sendSignal],
    );

    const playChessMove = useCallback(
        async (from: number, to: number) => {
            const activeRoomId = roomIdRef.current;
            const current = chessRef.current;
            if (
                !activeRoomId ||
                current.winner !== null ||
                current.turn !== current.myColor ||
                current.board[from]?.color !== current.myColor
            ) {
                return;
            }

            const legal = getLegalChessMoves(current.board, from);
            if (!legal.includes(to)) {
                return;
            }

            const partnerColor: ChessColor = current.myColor === 'w' ? 'b' : 'w';

            updateChess((prev) => {
                const nextBoard = applyChessMove(prev.board, from, to);
                const { inCheck, winner } = evaluateChessStatus(
                    nextBoard,
                    partnerColor,
                );

                if (winner === prev.myColor) {
                    playSfx(chikataSfx.win);
                } else if (winner === 'draw') {
                    playSfx(chikataSfx.draw);
                } else {
                    playSfx(chikataSfx.message);
                }

                return {
                    ...prev,
                    board: nextBoard,
                    turn: partnerColor,
                    inCheck,
                    winner,
                    lastMove: [from, to],
                    myScore:
                        winner === prev.myColor
                            ? prev.myScore + 1
                            : prev.myScore,
                };
            });

            await sendSignal(activeRoomId, 'game', {
                game: 'chess',
                action: 'move',
                cell: from * 64 + to,
            }).catch(() => {});
        },
        [playSfx, sendSignal, updateChess],
    );

    const resetChess = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        updateChess((prev) => ({
            ...prev,
            board: createInitialChessBoard(),
            myColor: prev.myColor === 'w' ? 'b' : 'w',
            turn: 'w',
            inCheck: false,
            winner: null,
            lastMove: null,
        }));

        if (activeRoomId) {
            await sendSignal(activeRoomId, 'game', {
                game: 'chess',
                action: 'reset',
            }).catch(() => {});
        }
    }, [sendSignal, updateChess]);

    // Pinoy Henyo actions
    const drawHenyoWord = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        if (!activeRoomId) {
            return;
        }
        const pickedIdx = pickUnseenIndex(
            seenHenyoRef.current,
            HENYO_WORDS.length,
        );
        const picked = HENYO_WORDS[pickedIdx];
        updateHenyo((prev) => ({
            ...prev,
            word: picked.word,
            category: picked.category,
            amClueGiver: true,
        }));
        playSfx(chikataSfx.message);
        await sendSignal(activeRoomId, 'game', {
            game: 'henyo',
            action: 'draw',
            prompt: `${picked.word}|${picked.category}`,
        }).catch(() => {});
    }, [playSfx, sendSignal, updateHenyo]);

    const markHenyoCorrect = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        if (!activeRoomId || !henyoRef.current.amClueGiver) {
            return;
        }
        updateHenyo((prev) => ({
            ...prev,
            word: null,
            category: null,
            amClueGiver: false,
            partnerScore: prev.partnerScore + 1,
        }));
        playSfx(chikataSfx.win);
        await sendSignal(activeRoomId, 'game', {
            game: 'henyo',
            action: 'correct',
        }).catch(() => {});
    }, [playSfx, sendSignal, updateHenyo]);

    const swapHenyoRoles = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        updateHenyo((prev) => ({
            ...prev,
            word: null,
            category: null,
            amClueGiver: !prev.amClueGiver,
        }));
        if (activeRoomId) {
            await sendSignal(activeRoomId, 'game', {
                game: 'henyo',
                action: 'reset',
            }).catch(() => {});
        }
    }, [sendSignal, updateHenyo]);

    // This or That (Compatibility Test) actions
    const pickTot = useCallback(
        async (choice: 'a' | 'b') => {
            const activeRoomId = roomIdRef.current;
            if (!activeRoomId || totRef.current.myChoice !== null) {
                return;
            }
            updateTot((prev) => {
                const bothPicked = prev.partnerChoice !== null;
                const isMatch = bothPicked && prev.partnerChoice === choice;
                if (bothPicked) {
                    playSfx(isMatch ? chikataSfx.win : chikataSfx.draw);
                } else {
                    playSfx(chikataSfx.message);
                }
                return {
                    ...prev,
                    myChoice: choice,
                    matches: isMatch ? prev.matches + 1 : prev.matches,
                    finished: bothPicked && prev.round >= 5,
                };
            });
            await sendSignal(activeRoomId, 'game', {
                game: 'tot',
                action: 'pick',
                choice,
            }).catch(() => {});
        },
        [playSfx, sendSignal, updateTot],
    );

    const nextTotRound = useCallback(async () => {
        if (!totRef.current.myChoice || !totRef.current.partnerChoice) {
            return;
        }
        const activeRoomId = roomIdRef.current;
        const nextIdx = pickUnseenIndex(
            seenTotRef.current,
            TOT_PAIRS.length,
            totRef.current.pairIndex,
        );
        const nextRound = Math.min(5, totRef.current.round + 1);
        updateTot((prev) => ({
            ...prev,
            pairIndex: nextIdx,
            round: nextRound,
            myChoice: null,
            partnerChoice: null,
            finished: false,
        }));
        if (activeRoomId) {
            await sendSignal(activeRoomId, 'game', {
                game: 'tot',
                action: 'next_round',
                round: nextRound,
                cell: nextIdx,
            }).catch(() => {});
        }
    }, [sendSignal, updateTot]);

    const resetTot = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        const nextIdx = pickUnseenIndex(
            seenTotRef.current,
            TOT_PAIRS.length,
            totRef.current.pairIndex,
        );
        updateTot(() => ({
            pairIndex: nextIdx,
            round: 1,
            matches: 0,
            myChoice: null,
            partnerChoice: null,
            finished: false,
        }));
        if (activeRoomId) {
            await sendSignal(activeRoomId, 'game', {
                game: 'tot',
                action: 'reset',
                cell: nextIdx,
            }).catch(() => {});
        }
    }, [sendSignal, updateTot]);

    // Connect 4 actions
    const playConnect4 = useCallback(
        async (col: number) => {
            const activeRoomId = roomIdRef.current;
            const current = c4Ref.current;
            if (
                !activeRoomId ||
                current.winner !== null ||
                current.turn !== current.myDisc
            ) {
                return;
            }
            const dropped = dropConnect4Disc(
                current.board,
                col,
                current.myDisc,
            );
            if (!dropped) {
                return;
            }
            const winner = checkConnect4Winner(dropped.board);
            const partnerDisc: Connect4Disc =
                current.myDisc === 'R' ? 'Y' : 'R';
            if (winner === current.myDisc) {
                playSfx(chikataSfx.win);
            } else if (winner === 'draw') {
                playSfx(chikataSfx.draw);
            } else {
                playSfx(chikataSfx.message);
            }
            updateC4((prev) => ({
                ...prev,
                board: dropped.board,
                turn: partnerDisc,
                winner,
                lastIndex: dropped.index,
                myScore:
                    winner === prev.myDisc ? prev.myScore + 1 : prev.myScore,
            }));
            await sendSignal(activeRoomId, 'game', {
                game: 'c4',
                action: 'move',
                cell: col,
            }).catch(() => {});
        },
        [playSfx, sendSignal, updateC4],
    );

    const resetConnect4 = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        updateC4((prev) => ({
            ...prev,
            board: createEmptyConnect4Board(),
            myDisc: prev.myDisc === 'R' ? 'Y' : 'R',
            turn: 'R',
            winner: null,
            lastIndex: null,
        }));
        if (activeRoomId) {
            await sendSignal(activeRoomId, 'game', {
                game: 'c4',
                action: 'reset',
            }).catch(() => {});
        }
    }, [sendSignal, updateC4]);

    // Would You Rather actions
    const pickWyr = useCallback(
        async (choice: 'a' | 'b') => {
            const activeRoomId = roomIdRef.current;
            if (!activeRoomId || wyrRef.current.myChoice !== null) {
                return;
            }
            updateWyr((prev) => {
                if (prev.partnerChoice !== null) {
                    playSfx(
                        prev.partnerChoice === choice
                            ? chikataSfx.win
                            : chikataSfx.draw,
                    );
                } else {
                    playSfx(chikataSfx.message);
                }
                return {
                    ...prev,
                    myChoice: choice,
                };
            });
            await sendSignal(activeRoomId, 'game', {
                game: 'wyr',
                action: 'pick',
                choice,
            }).catch(() => {});
        },
        [playSfx, sendSignal, updateWyr],
    );

    const nextWyr = useCallback(async () => {
        if (!wyrRef.current.myChoice || !wyrRef.current.partnerChoice) {
            return;
        }
        const activeRoomId = roomIdRef.current;
        const nextIdx = pickUnseenIndex(
            seenWyrRef.current,
            WYR_QUESTIONS.length,
            wyrRef.current.questionIndex,
        );
        updateWyr(() => ({
            questionIndex: nextIdx,
            myChoice: null,
            partnerChoice: null,
        }));
        if (activeRoomId) {
            await sendSignal(activeRoomId, 'game', {
                game: 'wyr',
                action: 'next_round',
                cell: nextIdx,
            }).catch(() => {});
        }
    }, [sendSignal, updateWyr]);

    // Red Flag or Green Flag (Chikata Signature Game) actions
    const pickFlag = useCallback(
        async (choice: 'red' | 'green') => {
            const activeRoomId = roomIdRef.current;
            if (!activeRoomId || flagRef.current.myChoice !== null) {
                return;
            }
            updateFlag((prev) => {
                const bothDone = prev.partnerChoice !== null;
                const matched = bothDone && prev.partnerChoice === choice;
                if (bothDone) {
                    playSfx(matched ? chikataSfx.win : chikataSfx.draw);
                } else {
                    playSfx(chikataSfx.message);
                }
                return {
                    ...prev,
                    myChoice: choice,
                    matches: prev.matches + (matched ? 1 : 0),
                    rounds: prev.rounds + (bothDone ? 1 : 0),
                };
            });
            await sendSignal(activeRoomId, 'game', {
                game: 'flag',
                action: 'pick',
                choice,
            }).catch(() => {});
        },
        [playSfx, sendSignal, updateFlag],
    );

    const nextFlag = useCallback(async () => {
        if (!flagRef.current.myChoice || !flagRef.current.partnerChoice) {
            return;
        }
        const activeRoomId = roomIdRef.current;
        const nextIdx = pickUnseenIndex(
            seenFlagRef.current,
            FLAG_SCENARIOS.length,
            flagRef.current.scenarioIndex,
        );
        updateFlag((prev) => ({
            ...prev,
            scenarioIndex: nextIdx,
            myChoice: null,
            partnerChoice: null,
        }));
        if (activeRoomId) {
            await sendSignal(activeRoomId, 'game', {
                game: 'flag',
                action: 'next_round',
                cell: nextIdx,
            }).catch(() => {});
        }
    }, [sendSignal, updateFlag]);

    // Memory Flip actions
    const flipMemoryCard = useCallback(
        async (cardIdx: number) => {
            const activeRoomId = roomIdRef.current;
            const current = memRef.current;
            if (
                !activeRoomId ||
                !current.myTurn ||
                current.winner !== null ||
                cardIdx < 0 ||
                cardIdx >= current.cards.length ||
                current.matched.includes(cardIdx) ||
                current.flipped.includes(cardIdx) ||
                current.flipped.length >= 2
            ) {
                return;
            }
            updateMem((prev) => {
                const nextFlipped = [...prev.flipped, cardIdx];
                if (nextFlipped.length === 1) {
                    playSfx(chikataSfx.message);
                    return { ...prev, flipped: nextFlipped };
                }
                const [a, b] = nextFlipped;
                if (prev.cards[a] === prev.cards[b]) {
                    const nextMatched = [...prev.matched, a, b];
                    const nextMyScore = prev.myScore + 1;
                    const done = nextMatched.length === prev.cards.length;
                    const winner = done
                        ? nextMyScore > prev.partnerScore
                            ? 'self'
                            : prev.partnerScore > nextMyScore
                              ? 'partner'
                              : 'draw'
                        : null;
                    playSfx(chikataSfx.win);
                    return {
                        ...prev,
                        flipped: [],
                        matched: nextMatched,
                        myScore: nextMyScore,
                        winner,
                    };
                }
                if (memFlipTimerRef.current !== null) {
                    window.clearTimeout(memFlipTimerRef.current);
                }
                memFlipTimerRef.current = window.setTimeout(() => {
                    memFlipTimerRef.current = null;
                    updateMem((curr) => ({
                        ...curr,
                        flipped: [],
                        myTurn: false,
                    }));
                }, 850);
                return { ...prev, flipped: nextFlipped };
            });
            await sendSignal(activeRoomId, 'game', {
                game: 'mem',
                action: 'move',
                cell: cardIdx,
            }).catch(() => {});
        },
        [playSfx, sendSignal, updateMem],
    );

    const resetMemory = useCallback(async () => {
        const activeRoomId = roomIdRef.current;
        const freshDeck = createShuffledMemoryDeck();
        if (memFlipTimerRef.current !== null) {
            window.clearTimeout(memFlipTimerRef.current);
            memFlipTimerRef.current = null;
        }
        updateMem((prev) => ({
            cards: freshDeck,
            flipped: [],
            matched: [],
            myTurn: !prev.myTurn,
            myScore: 0,
            partnerScore: 0,
            winner: null,
        }));
        if (activeRoomId) {
            await sendSignal(activeRoomId, 'game', {
                game: 'mem',
                action: 'reset',
                prompt: freshDeck.join(','),
            }).catch(() => {});
        }
    }, [sendSignal, updateMem]);

    const notifyTyping = useCallback(() => {
        const activeRoomId = roomIdRef.current;
        if (!activeRoomId) {
            return;
        }

        const now = Date.now();
        if (now - lastTypingSentAtRef.current < 1500) {
            return;
        }

        lastTypingSentAtRef.current = now;
        void sendSignal(activeRoomId, 'typing').catch(() => {});
    }, [sendSignal]);

    const toggleSound = useCallback(() => {
        setIsSoundMuted((prev) => {
            const next = !prev;
            soundMutedRef.current = next;
            return next;
        });
    }, []);

    const reportPartner = useCallback(
        async (reason: ReportReason) => {
            const activeRoomId = roomIdRef.current;
            const activePeerId = peerIdRef.current;
            const activePeerToken = peerTokenRef.current;

            if (!activeRoomId || !activePeerId || !activePeerToken) {
                return;
            }

            await chikataPost(reportRoute.url(), {
                peer_id: activePeerId,
                peer_token: activePeerToken,
                room_id: activeRoomId,
                reason,
            }).catch(() => {});

            teardownPeerConnection();
            leaveRoomChannel();
            setStatus('disconnected');
            setMessages((prev) => [
                ...prev,
                createSystemMessage('User reported. Call ended.'),
            ]);
        },
        [leaveRoomChannel, teardownPeerConnection],
    );

    // 15-second safety timeout while connecting so dead/ghost peers never hang forever
    useEffect(() => {
        if (status !== 'connecting') {
            return;
        }

        const timer = window.setTimeout(() => {
            if (
                peerConnectionRef.current?.connectionState === 'connected' ||
                peerConnectionRef.current?.iceConnectionState === 'connected' ||
                peerConnectionRef.current?.iceConnectionState === 'completed'
            ) {
                return;
            }
            teardownPeerConnection();
            leaveRoomChannel();
            setConnectionDetail('Connection timed out. Tap Find Next!');
            setStatus('disconnected');
        }, 15000);

        return () => window.clearTimeout(timer);
    }, [leaveRoomChannel, status, teardownPeerConnection]);

    // 3000ms queue heartbeat while searching: keeps peer fresh (no ghost matches),
    // catches any missed WebSocket MatchFound events, and auto-pauses searching if
    // the browser/app moves to background (prevents FB in-app browser + Chrome self-match on CP)
    useEffect(() => {
        if (status !== 'searching') {
            return;
        }

        let hideGraceTimer: number | null = null;

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                if (hideGraceTimer !== null) {
                    window.clearTimeout(hideGraceTimer);
                    hideGraceTimer = null;
                }
                return;
            }

            // Wait 2.5s before leaving queue so brief mobile prompts/flickers don't interrupt searching
            if (hideGraceTimer === null) {
                hideGraceTimer = window.setTimeout(() => {
                    hideGraceTimer = null;
                    if (document.visibilityState !== 'hidden') {
                        return;
                    }

                    if (peerIdRef.current && peerTokenRef.current) {
                        void chikataPost(
                            leaveRoute.url(),
                            {
                                peer_id: peerIdRef.current,
                                peer_token: peerTokenRef.current,
                                room_id: roomIdRef.current,
                                reason: 'left',
                            },
                            { keepalive: true },
                        ).catch(() => {});
                    }

                    setStatus('ready');
                }, 2500);
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        const interval = window.setInterval(async () => {
            if (
                document.visibilityState === 'hidden' ||
                !peerIdRef.current ||
                !peerTokenRef.current
            ) {
                return;
            }

            try {
                const res = await chikataPost<JoinResponse>(
                    heartbeatRoute.url(),
                    {
                        peer_id: peerIdRef.current,
                        peer_token: peerTokenRef.current,
                    },
                );

                if (res.status === 'matched' && res.room_id && res.partner) {
                    enterRoom(
                        res.room_id,
                        Boolean(res.initiator),
                        res.partner,
                        res.shared_interests ?? [],
                    );
                } else if (res.status === 'idle') {
                    await joinQueue();
                }
            } catch {
                // Retry on next 3000ms tick
            }
        }, 3000);

        return () => {
            if (hideGraceTimer !== null) {
                window.clearTimeout(hideGraceTimer);
            }
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange,
            );
            window.clearInterval(interval);
        };
    }, [enterRoom, joinQueue, status]);

    // Cleanly notify partner & release media when user closes the browser tab
    useEffect(() => {
        const handlePageHide = () => {
            if (peerIdRef.current && peerTokenRef.current) {
                void chikataPost(
                    leaveRoute.url(),
                    {
                        peer_id: peerIdRef.current,
                        peer_token: peerTokenRef.current,
                        room_id: roomIdRef.current,
                        reason: 'closed',
                    },
                    { keepalive: true },
                );
            }

            if (localStreamRef.current) {
                localStreamRef.current
                    .getTracks()
                    .forEach((track) => track.stop());
            }
        };

        window.addEventListener('pagehide', handlePageHide);
        window.addEventListener('beforeunload', handlePageHide);

        return () => {
            window.removeEventListener('pagehide', handlePageHide);
            window.removeEventListener('beforeunload', handlePageHide);
            handlePageHide();
            teardownPeerConnection();
            leaveRoomChannel();
            if (peerIdRef.current && echoRef.current) {
                echoRef.current.leave(`chikata.peer.${peerIdRef.current}`);
            }
        };
    }, [leaveRoomChannel, teardownPeerConnection]);

    return {
        status,
        connectionDetail,
        mediaError,
        localStream,
        remoteStream,
        partner,
        sharedInterests,
        messages,
        isMuted,
        isCameraOff,
        partnerCameraOff,
        isSoundMuted,
        partnerTyping,
        activeGame,
        isGamesExpanded,
        rps,
        ttt,
        tod,
        chess,
        henyo,
        tot,
        c4,
        wyr,
        flag,
        mem,
        startChat,
        findMatch,
        nextMatch,
        pauseChat,
        stopChat,
        toggleMute,
        toggleCamera,
        toggleSound,
        sendChatMessage,
        notifyTyping,
        toggleRps,
        toggleGamesExpanded,
        selectGame,
        pickRps,
        nextRpsRound,
        playTttMove,
        resetTtt,
        drawTruthOrDare,
        playChessMove,
        resetChess,
        drawHenyoWord,
        markHenyoCorrect,
        swapHenyoRoles,
        pickTot,
        nextTotRound,
        resetTot,
        playConnect4,
        resetConnect4,
        pickWyr,
        nextWyr,
        pickFlag,
        nextFlag,
        flipMemoryCard,
        resetMemory,
        reportPartner,
    };
}
