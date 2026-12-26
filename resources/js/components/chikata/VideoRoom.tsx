import {
    ArrowLeft,
    Camera,
    Check,
    Download,
    Eye,
    EyeOff,
    Flag,
    Gamepad2,
    Loader2,
    MessageSquare,
    Mic,
    MicOff,
    Play,
    SkipForward,
    Sparkles,
    Square,
    UserX,
    Video,
    VideoOff,
    Volume2,
    VolumeX,
    X,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import ChatBox from '@/components/chikata/ChatBox';
import {
    ChristmasLights,
    SnowmanBuddy,
} from '@/components/chikata/ChristmasDecor';
import FallingLeaves from '@/components/chikata/FallingLeaves';
import ThemePicker from '@/components/chikata/ThemePicker';

const GameHub = lazy(() => import('@/components/chikata/GameHub'));
import {
    type ChikataThemeId,
    getThemeConfig,
} from '@/hooks/use-chikata-theme';
import type {
    CallStatus,
    ChatMessage,
    ChessState,
    Connect4State,
    FlagState,
    GameType,
    HenyoState,
    MemoryState,
    PartnerInfo,
    ReportReason,
    RpsChoice,
    RpsState,
    TodState,
    TttState,
    WyrState,
} from '@/hooks/use-chikata-webrtc';
import { useMicActivity } from '@/hooks/use-mic-activity';
import { captureDuoSelfie } from '@/lib/chikata-selfie';
import { chikataSfx } from '@/lib/chikata-sfx';

interface VideoRoomProps {
    theme: ChikataThemeId;
    onSelectTheme: (theme: ChikataThemeId) => void;
    topGame?: GameType | null;
    status: CallStatus;
    onlineCount: number;
    connectionDetail: string;
    localStream: MediaStream | null;
    remoteStream: MediaStream | null;
    partner: PartnerInfo | null;
    sharedInterests: string[];
    messages: ChatMessage[];
    isMuted: boolean;
    isCameraOff: boolean;
    partnerCameraOff: boolean;
    isSoundMuted: boolean;
    partnerTyping: boolean;
    activeGame: GameType;
    isGamesExpanded: boolean;
    rps: RpsState;
    ttt: TttState;
    tod: TodState;
    chess: ChessState;
    henyo: HenyoState;
    c4: Connect4State;
    wyr: WyrState;
    flag: FlagState;
    mem: MemoryState;
    onStartMatch: () => void;
    onNext: () => void;
    onPause: () => void;
    onExit: () => void;
    onToggleMute: () => void;
    onToggleCamera: () => void;
    onToggleSound: () => void;
    onSendMessage: (text: string) => Promise<void>;
    onTyping: () => void;
    onToggleRps: () => void;
    onToggleGamesExpanded: () => void;
    onSelectGame: (game: GameType) => void;
    onPickRps: (choice: RpsChoice) => void;
    onNextRpsRound: () => void;
    onPlayTtt: (cellIdx: number) => void;
    onResetTtt: () => void;
    onDrawTod: (mode: 'truth' | 'dare', prompt: string) => void;
    onPlayChess: (from: number, to: number) => void;
    onResetChess: () => void;
    onDrawHenyo: () => void;
    onMarkHenyoCorrect: () => void;
    onSwapHenyo: () => void;
    onPlayC4: (col: number) => void;
    onResetC4: () => void;
    onPickWyr: (choice: 'a' | 'b') => void;
    onNextWyr: () => void;
    onPickFlag: (choice: 'red' | 'green') => void;
    onNextFlag: () => void;
    onFlipMemory: (cardIdx: number) => void;
    onResetMemory: () => void;
    onReport: (reason: ReportReason) => Promise<void>;
}

const GAME_NAMES: Record<GameType, string> = {
    flag: 'Red or Green Flag',
    rps: 'Bato-Pik',
    tod: 'Truth or Dare',
    henyo: 'Pinoy Henyo',
    wyr: 'Would You Rather',
    ttt: 'Tic-Tac-Toe',
    c4: 'Connect 4',
    chess: 'Chess',
    mem: 'Memory Flip',
};

const STATUS_BADGE: Record<
    Exclude<CallStatus, 'idle' | 'requesting_media'>,
    { text: string; bg: string; dot: string }
> = {
    ready: {
        text: 'Ready',
        bg: 'bg-[#FFFDF5]',
        dot: 'bg-[var(--chikata-primary)]',
    },
    searching: {
        text: 'Searching...',
        bg: 'bg-[#FBE37A]',
        dot: 'bg-[#1A1D1A] animate-pulse',
    },
    connecting: {
        text: 'Connecting...',
        bg: 'bg-[#A8DCFF]',
        dot: 'bg-[#1A1D1A] animate-pulse',
    },
    connected: {
        text: 'Connected',
        bg: 'bg-[#9BE7B8]',
        dot: 'bg-[var(--chikata-primary)]',
    },
    disconnected: {
        text: 'Disconnected',
        bg: 'bg-[#FFD6E8]',
        dot: 'bg-[#E84C3D]',
    },
};

export default function VideoRoom({
    theme,
    onSelectTheme,
    topGame = null,
    status,
    onlineCount,
    connectionDetail,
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
    c4,
    wyr,
    flag,
    mem,
    onStartMatch,
    onNext,
    onPause,
    onExit,
    onToggleMute,
    onToggleCamera,
    onToggleSound,
    onSendMessage,
    onTyping,
    onToggleRps,
    onToggleGamesExpanded,
    onSelectGame,
    onPickRps,
    onNextRpsRound,
    onPlayTtt,
    onResetTtt,
    onDrawTod,
    onPlayChess,
    onResetChess,
    onDrawHenyo,
    onMarkHenyoCorrect,
    onSwapHenyo,
    onPlayC4,
    onResetC4,
    onPickWyr,
    onNextWyr,
    onPickFlag,
    onNextFlag,
    onFlipMemory,
    onResetMemory,
    onReport,
}: VideoRoomProps) {
    const localVideoRef = useRef<HTMLVideoElement | null>(null);
    const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
    const [chatOpen, setChatOpen] = useState(false);
    const [reportMenuOpen, setReportMenuOpen] = useState(false);
    const [seenMessageCount, setSeenMessageCount] = useState(0);
    const [selfieFlash, setSelfieFlash] = useState(false);
    const [selfieDataUrl, setSelfieDataUrl] = useState<string | null>(null);
    const [selfieSaved, setSelfieSaved] = useState(false);
    const [isRemoteVideoReady, setIsRemoteVideoReady] = useState(false);
    const [remotePlayBlocked, setRemotePlayBlocked] = useState(false);
    const [isLocalVideoReady, setIsLocalVideoReady] = useState(false);
    const [isRemoteBlurred, setIsRemoteBlurred] = useState(false);
    const [isWideFit, setIsWideFit] = useState(true);
    const [partnerVolume, setPartnerVolume] = useState(100);
    const [volumeMenuOpen, setVolumeMenuOpen] = useState(false);
    const [camCountdown, setCamCountdown] = useState<number | null>(null);
    const [partnerInvitedGame, setPartnerInvitedGame] =
        useState<GameType | null>(null);
    const volumeMenuRef = useRef<HTMLDivElement | null>(null);
    const reportMenuRef = useRef<HTMLDivElement | null>(null);
    const isLocalSpeaking = useMicActivity(localStream, !isMuted);
    const isRemoteSpeaking = useMicActivity(
        remoteStream,
        status === 'connected',
    );

    const handleSnapSelfie = () => {
        if (!remoteVideoRef.current || !localVideoRef.current) {
            return;
        }

        if (!isSoundMuted) {
            chikataSfx.shutter();
        }
        setSelfieFlash(true);
        window.setTimeout(() => setSelfieFlash(false), 180);

        const dataUrl = captureDuoSelfie(
            remoteVideoRef.current,
            localVideoRef.current,
            partner?.nickname ?? 'Stranger',
        );
        if (dataUrl) {
            setSelfieSaved(false);
            setSelfieDataUrl(dataUrl);
        }
    };

    const handleDownloadSelfie = () => {
        if (!selfieDataUrl) {
            return;
        }

        const link = document.createElement('a');
        link.href = selfieDataUrl;
        link.download = `chikata-selfie-${Date.now()}.png`;
        link.click();
        setSelfieSaved(true);
    };

    const unreadCount = chatOpen
        ? 0
        : Math.max(
              0,
              messages.filter((m) => m.sender === 'partner').length -
                  seenMessageCount,
          );

    const toggleChat = () => {
        setChatOpen((prev) => {
            const next = !prev;
            if (next) {
                setSeenMessageCount(
                    messages.filter((m) => m.sender === 'partner').length,
                );
            }
            return next;
        });
    };

    useEffect(() => {
        setIsLocalVideoReady(false);
        const video = localVideoRef.current;
        if (video) {
            video.srcObject = localStream;
            if (localStream && video.readyState >= 2 && video.videoWidth > 0) {
                setIsLocalVideoReady(true);
            }
        }
    }, [localStream]);

    useEffect(() => {
        setIsRemoteVideoReady(false);
        setRemotePlayBlocked(false);
        setIsRemoteBlurred(false);
        const video = remoteVideoRef.current;
        if (!video) {
            return;
        }

        video.setAttribute('playsinline', 'true');
        video.setAttribute('webkit-playsinline', 'true');
        video.srcObject = remoteStream;

        if (!remoteStream) {
            return;
        }

        const tryPlayAndReveal = () => {
            void video
                .play()
                .then(() => {
                    setRemotePlayBlocked(false);
                    if (video.videoWidth > 0) {
                        setIsRemoteVideoReady(true);
                    }
                })
                .catch(() => {
                    // iOS Safari may block unmuted autoplay until user taps
                    setRemotePlayBlocked(true);
                });
            if (video.readyState >= 2 && video.videoWidth > 0) {
                setIsRemoteVideoReady(true);
            }
        };

        tryPlayAndReveal();

        // Listen for video track unmute AND dynamic addtrack (fires on iOS/Android when video arrives after audio)
        const handleTrackUnmute = () => {
            tryPlayAndReveal();
        };
        const bindTrackListeners = () => {
            remoteStream.getVideoTracks().forEach((track) => {
                track.removeEventListener('unmute', handleTrackUnmute);
                track.addEventListener('unmute', handleTrackUnmute);
            });
        };
        const handleAddTrack = () => {
            bindTrackListeners();
            tryPlayAndReveal();
        };
        bindTrackListeners();
        remoteStream.addEventListener('addtrack', handleAddTrack);

        // Lightweight safety poll that clears itself as soon as first video frame decodes
        const readyCheckInterval = window.setInterval(() => {
            if (video.videoWidth > 0 && video.readyState >= 2) {
                setIsRemoteVideoReady(true);
                setRemotePlayBlocked(false);
                window.clearInterval(readyCheckInterval);
            } else if (video.paused && remoteStream.active) {
                void video.play().catch(() => {
                    setRemotePlayBlocked(true);
                });
            }
        }, 350);

        return () => {
            window.clearInterval(readyCheckInterval);
            remoteStream.removeEventListener('addtrack', handleAddTrack);
            remoteStream.getVideoTracks().forEach((track) => {
                track.removeEventListener('unmute', handleTrackUnmute);
            });
        };
    }, [remoteStream]);

    // Sync adjustable partner call volume to the remote <video> element
    useEffect(() => {
        const video = remoteVideoRef.current;
        if (!video) {
            return;
        }
        const normalized = Math.max(0, Math.min(1, partnerVolume / 100));
        video.volume = normalized;
        video.muted = normalized === 0;
    }, [partnerVolume, remoteStream]);

    useEffect(() => {
        if (!volumeMenuOpen && !reportMenuOpen) {
            return;
        }
        const handleOutside = (event: MouseEvent) => {
            if (
                volumeMenuOpen &&
                volumeMenuRef.current &&
                !volumeMenuRef.current.contains(event.target as Node)
            ) {
                setVolumeMenuOpen(false);
            }
            if (
                reportMenuOpen &&
                reportMenuRef.current &&
                !reportMenuRef.current.contains(event.target as Node)
            ) {
                setReportMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [volumeMenuOpen, reportMenuOpen]);

    useEffect(() => {
        if (rps.hasChallenge) {
            setPartnerInvitedGame(activeGame);
        }
    }, [activeGame, rps.hasChallenge]);

    useEffect(() => {
        if (status !== 'connected') {
            setPartnerInvitedGame(null);
        }
    }, [status]);

    const handleSafeToggleCamera = () => {
        if (camCountdown !== null) {
            setCamCountdown(null);
            return;
        }
        if (!isCameraOff) {
            // Instant turn-off for immediate privacy
            onToggleCamera();
            return;
        }
        // 3-second safety delay before turning camera back ON so user can cancel if not ready
        setCamCountdown(3);
    };

    useEffect(() => {
        if (camCountdown === null) {
            return;
        }
        if (camCountdown <= 0) {
            setCamCountdown(null);
            if (isCameraOff) {
                onToggleCamera();
            }
            return;
        }
        const timer = window.setTimeout(() => {
            setCamCountdown((prev) => (prev !== null ? prev - 1 : null));
        }, 1000);
        return () => window.clearTimeout(timer);
    }, [camCountdown, isCameraOff, onToggleCamera]);

    // Keyboard shortcuts: Esc = Next, M = Mute, C = Camera (ignored while typing)
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === 'INPUT' ||
                    target.tagName === 'TEXTAREA' ||
                    target.isContentEditable)
            ) {
                return;
            }

            if (event.key === 'Escape' && status !== 'ready') {
                event.preventDefault();
                onNext();
            } else if (event.key === 'm' || event.key === 'M') {
                event.preventDefault();
                onToggleMute();
            } else if (event.key === 'c' || event.key === 'C') {
                event.preventDefault();
                handleSafeToggleCamera();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [camCountdown, isCameraOff, onNext, onToggleCamera, onToggleMute, status]);

    const currentStatus =
        status === 'ready' ||
        status === 'searching' ||
        status === 'connecting' ||
        status === 'connected' ||
        status === 'disconnected'
            ? STATUS_BADGE[status]
            : STATUS_BADGE.ready;

    const themeConfig = getThemeConfig(theme);

    return (
        <div
            className={`chikata-paper chikata-dots relative flex h-dvh w-full gap-3 overflow-hidden px-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] text-[#1A1D1A] transition-colors duration-300 sm:gap-4 sm:px-4 sm:pb-4 ${themeConfig.bgClass} ${
                themeConfig.isChristmas ? 'pt-7 sm:pt-9' : 'pt-3 sm:pt-4'
            }`}
        >
            {themeConfig.isChristmas && <ChristmasLights />}
            <FallingLeaves theme={theme} />
            {themeConfig.isChristmas && <SnowmanBuddy compact />}

            {/* Main Column: Top Bar + 50/50 Split Cams + Bottom Dock */}
            <div className="relative z-10 flex min-h-0 min-w-0 grow flex-col gap-2.5 sm:gap-3.5">
                {/* Top Header Strip — zero overlap across 320px phones, iPads & desktops */}
                <header className="flex shrink-0 items-center justify-between gap-1 sm:gap-2">
                    <div className="flex min-w-0 items-center gap-1 sm:gap-2">
                        <button
                            type="button"
                            onClick={onExit}
                            aria-label="Back to home"
                            title="Back to home"
                            className="chikata-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFFDF5] text-[#1A1D1A] sm:h-9 sm:w-9"
                        >
                            <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
                        </button>

                        <div className="hidden items-center gap-1.5 rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-2.5 py-1 shadow-[2px_2px_0_#1A1D1A] md:flex md:gap-2 md:px-3 md:py-1.5 md:shadow-[3px_3px_0_#1A1D1A]">
                            <Video className="h-3.5 w-3.5 text-[var(--chikata-primary)] sm:h-4 sm:w-4" />
                            <span className="text-[11px] font-black tracking-tight uppercase sm:text-xs">
                                CHIKATA
                            </span>
                        </div>

                        <div
                            className={`inline-flex min-w-0 items-center gap-1 rounded-xl border-2 border-[#1A1D1A] px-2 py-1 text-[10px] font-extrabold shadow-[2px_2px_0_#1A1D1A] sm:gap-2 sm:px-3 sm:py-1.5 sm:text-xs sm:shadow-[3px_3px_0_#1A1D1A] ${currentStatus.bg}`}
                        >
                            <span
                                className={`h-2 w-2 shrink-0 rounded-full ${currentStatus.dot}`}
                            />
                            <span className="truncate">{currentStatus.text}</span>
                        </div>

                        <div
                            title={`${Math.max(1, onlineCount)} online`}
                            className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#1A1D1A] bg-[#9BE7B8] px-2 py-1 text-[10px] font-extrabold shadow-[2px_2px_0_#1A1D1A] sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs sm:shadow-[3px_3px_0_#1A1D1A]"
                        >
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--chikata-primary)]" />
                            <span>{Math.max(1, onlineCount)}</span>
                            <span className="hidden sm:inline">online</span>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                        {sharedInterests.length > 0 &&
                            status !== 'searching' && (
                                <div className="hidden items-center gap-1.5 rounded-xl border-2 border-[#1A1D1A] bg-[#FFD6E8] px-3 py-1.5 text-xs font-extrabold shadow-[3px_3px_0_#1A1D1A] lg:inline-flex">
                                    <Sparkles className="h-3.5 w-3.5" />
                                    <span className="max-w-36 truncate">
                                        {sharedInterests.join(', ')}
                                    </span>
                                </div>
                            )}

                        {status === 'connected' && (
                            <button
                                type="button"
                                onClick={handleSnapSelfie}
                                aria-label="Take Duo Selfie"
                                title="Take Duo Selfie"
                                className="chikata-btn inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#FBE37A] text-[11px] font-black text-[#1A1D1A] uppercase sm:h-9 sm:w-auto sm:px-3 sm:text-xs"
                            >
                                <Camera
                                    className="h-4 w-4"
                                    strokeWidth={2.5}
                                />
                                <span className="hidden sm:inline">Selfie</span>
                            </button>
                        )}

                        <ThemePicker
                            theme={theme}
                            onSelect={onSelectTheme}
                            compact
                        />

                        <div ref={volumeMenuRef} className="relative">
                            <button
                                type="button"
                                onClick={() =>
                                    setVolumeMenuOpen((prev) => !prev)
                                }
                                aria-label="Adjust call volume and sound effects"
                                aria-expanded={volumeMenuOpen}
                                aria-haspopup="dialog"
                                title={`Call Volume (${partnerVolume}%)`}
                                className={`chikata-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#1A1D1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBE37A] sm:h-9 sm:w-9 ${
                                    partnerVolume === 0
                                        ? 'bg-[#FFD6E8]'
                                        : 'bg-[#FFFDF5]'
                                }`}
                            >
                                {partnerVolume === 0 ? (
                                    <VolumeX
                                        className="h-4 w-4"
                                        strokeWidth={2.5}
                                    />
                                ) : (
                                    <Volume2
                                        className="h-4 w-4"
                                        strokeWidth={2.5}
                                    />
                                )}
                            </button>

                            {volumeMenuOpen && (
                                <div
                                    role="dialog"
                                    aria-label="Audio settings"
                                    className="chikata-panel-in absolute top-11 right-0 z-40 flex w-72 max-w-[calc(100vw-1.25rem)] flex-col gap-4 rounded-2xl border-2 border-[#1A1D1A] bg-[#FFFDF5] p-4 text-[#1A1D1A] shadow-[5px_5px_0_#1A1D1A] sm:w-80"
                                >
                                    <div className="flex flex-col gap-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <label
                                                htmlFor="chikata-call-volume"
                                                className="inline-flex items-center gap-2 text-xs font-black tracking-wide uppercase sm:text-[13px]"
                                            >
                                                <span className="flex h-6 w-6 items-center justify-center rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#9BE7B8]">
                                                    <Volume2
                                                        className="h-3.5 w-3.5 text-[#1A1D1A]"
                                                        strokeWidth={2.5}
                                                    />
                                                </span>
                                                <span>Call Volume</span>
                                            </label>
                                            <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#FBE37A] px-2.5 py-0.5 text-xs font-black shadow-[1px_1px_0_#1A1D1A]">
                                                {partnerVolume}%
                                            </span>
                                        </div>
                                        <input
                                            id="chikata-call-volume"
                                            type="range"
                                            min={0}
                                            max={100}
                                            step={5}
                                            value={partnerVolume}
                                            onChange={(e) =>
                                                setPartnerVolume(
                                                    Number(e.target.value),
                                                )
                                            }
                                            aria-label="Partner call volume"
                                            className="h-3.5 w-full cursor-pointer appearance-none rounded-full border-2 border-[#1A1D1A] bg-[#9BE7B8] accent-[var(--chikata-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--chikata-primary)]"
                                        />
                                        <div className="grid grid-cols-3 gap-2 pt-0.5">
                                            {[0, 50, 100].map((preset) => (
                                                <button
                                                    key={preset}
                                                    type="button"
                                                    aria-pressed={
                                                        partnerVolume === preset
                                                    }
                                                    onClick={() =>
                                                        setPartnerVolume(preset)
                                                    }
                                                    className={`min-h-9 cursor-pointer rounded-xl border-2 border-[#1A1D1A] py-1.5 text-xs font-black uppercase transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--chikata-primary)] ${
                                                        partnerVolume === preset
                                                            ? 'bg-[#FBE37A] shadow-[2px_2px_0_#1A1D1A]'
                                                            : 'bg-[#FDF6E3] hover:bg-[#FFFDF5]'
                                                    }`}
                                                >
                                                    {preset === 0
                                                        ? 'Mute'
                                                        : `${preset}%`}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="h-0.5 w-full bg-[#1A1D1A]/15" />

                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex flex-col">
                                            <span className="text-xs font-black tracking-wide uppercase sm:text-[13px]">
                                                Sound Effects
                                            </span>
                                            <span className="text-[11px] font-bold text-[#1A1D1A]/65">
                                                Clicks, matches &amp; games
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            aria-pressed={!isSoundMuted}
                                            onClick={onToggleSound}
                                            className={`chikata-btn min-h-9 min-w-16 rounded-xl px-3.5 py-1.5 text-xs font-black uppercase ${
                                                isSoundMuted
                                                    ? 'bg-[#FFD6E8]'
                                                    : 'bg-[#9BE7B8]'
                                            }`}
                                        >
                                            {isSoundMuted ? 'Off' : 'On'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {status === 'connected' && (
                            <div ref={reportMenuRef} className="relative">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setReportMenuOpen((prev) => !prev)
                                    }
                                    aria-label="Report user"
                                    aria-expanded={reportMenuOpen}
                                    aria-haspopup="menu"
                                    title="Report user"
                                    className="chikata-btn inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#FFFDF5] text-[11px] font-extrabold text-[#1A1D1A] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBE37A] sm:h-9 sm:w-auto sm:px-3 sm:text-xs"
                                >
                                    <Flag
                                        className="h-4 w-4 text-[#E84C3D]"
                                        strokeWidth={2.5}
                                    />
                                    <span className="hidden sm:inline">
                                        Report
                                    </span>
                                </button>

                                {reportMenuOpen && (
                                    <div
                                        role="menu"
                                        aria-label="Report stranger reasons"
                                        className="chikata-panel-in absolute top-11 right-0 z-40 flex w-64 max-w-[calc(100vw-1.25rem)] flex-col gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[#FFFDF5] p-3.5 text-[#1A1D1A] shadow-[5px_5px_0_#1A1D1A]"
                                    >
                                        <div className="border-b-2 border-[#1A1D1A]/15 pb-2">
                                            <div className="flex items-center gap-2 text-xs font-black tracking-wide text-[#E84C3D] uppercase sm:text-[13px]">
                                                <span className="flex h-6 w-6 items-center justify-center rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FFD6E8]">
                                                    <Flag
                                                        className="h-3.5 w-3.5 text-[#E84C3D]"
                                                        strokeWidth={2.5}
                                                    />
                                                </span>
                                                <span>Report Stranger</span>
                                            </div>
                                            <p className="mt-1 text-[11px] leading-snug font-bold text-[#1A1D1A]/70">
                                                Ends call &amp; blocks this user
                                                immediately.
                                            </p>
                                        </div>

                                        <div className="flex flex-col gap-1.5">
                                            {(
                                                [
                                                    [
                                                        'inappropriate',
                                                        'Inappropriate / Nudity',
                                                    ],
                                                    [
                                                        'harassment',
                                                        'Harassment / Abuse',
                                                    ],
                                                    ['spam', 'Spam / Bot'],
                                                    ['other', 'Other Reason'],
                                                ] as [ReportReason, string][]
                                            ).map(([value, label]) => (
                                                <button
                                                    key={value}
                                                    type="button"
                                                    role="menuitem"
                                                    onClick={() => {
                                                        setReportMenuOpen(false);
                                                        void onReport(value);
                                                    }}
                                                    className="min-h-10 cursor-pointer rounded-xl border-2 border-[#1A1D1A]/20 bg-[#FDF6E3] px-3.5 py-2 text-left text-xs font-black text-[#1A1D1A] transition hover:border-[#1A1D1A] hover:bg-[#FFD6E8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E84C3D] sm:text-[13px]"
                                                >
                                                    {label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </header>

                {/* Main Stage: 50/50 Cameras (Full Mode Games layout by default on mobile, tablet & desktop) */}
                <div
                    className={`flex min-h-0 grow flex-col ${
                        status === 'connected' && rps.isOpen
                            ? 'gap-2.5 md:flex-row md:items-stretch md:gap-4'
                            : ''
                    }`}
                >
                    {/* Video Cameras — top strip on phones, vertical side column on tablet & desktop when Games open */}
                    <div
                        className={`grid min-h-0 gap-2.5 sm:gap-4 ${
                            status === 'connected' && rps.isOpen
                                ? 'h-24 shrink-0 grid-cols-2 grid-rows-1 sm:h-28 md:h-auto md:w-56 md:grid-cols-1 md:grid-rows-2 md:gap-3 lg:w-72'
                                : 'grow grid-cols-1 grid-rows-2 md:grid-cols-2 md:grid-rows-1'
                        }`}
                    >
                        {/* Left / Top Panel: Stranger Camera */}
                        <section
                            className={`relative min-h-0 min-w-0 overflow-hidden rounded-2xl border-2 bg-[#18221D] shadow-[4px_4px_0_#1A1D1A] transition-shadow sm:rounded-3xl sm:shadow-[5px_5px_0_#1A1D1A] ${
                                isRemoteSpeaking
                                    ? 'border-[#9BE7B8] ring-2 ring-[#9BE7B8]/80'
                                    : 'border-[#1A1D1A]'
                            }`}
                        >
                            {/* Corner Name Tag */}
                            <div className="pointer-events-none absolute top-2 left-2 z-20 flex max-w-[70%] items-center gap-1.5 sm:top-3 sm:left-3 sm:gap-2">
                                <span className="truncate rounded-lg border-2 border-[#1A1D1A] bg-[#FFD6E8] px-2 py-0.5 text-[10px] font-black tracking-wide uppercase shadow-[2px_2px_0_#1A1D1A] sm:px-2.5 sm:py-1 sm:text-xs">
                                    {partner && status !== 'searching'
                                        ? partner.nickname
                                        : 'Stranger'}
                                </span>
                                {isRemoteSpeaking && (
                                    <span
                                        aria-label="Stranger is speaking"
                                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#1A1D1A] bg-[#9BE7B8] px-1.5 py-0.5 text-[10px] font-black text-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A] sm:px-2 sm:py-1 sm:text-[11px]"
                                    >
                                        <Mic
                                            className="h-3 w-3 animate-pulse"
                                            strokeWidth={2.75}
                                        />
                                        <span className="flex items-end gap-0.5">
                                            <span className="h-2 w-0.5 animate-bounce rounded-full bg-[var(--chikata-primary)]" />
                                            <span className="h-3 w-0.5 animate-bounce rounded-full bg-[var(--chikata-primary)] [animation-delay:120ms]" />
                                            <span className="h-2 w-0.5 animate-bounce rounded-full bg-[var(--chikata-primary)] [animation-delay:240ms]" />
                                        </span>
                                    </span>
                                )}
                                {status === 'connected' && partnerCameraOff && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#1A1D1A] bg-[#A8DCFF] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A] sm:px-2 sm:py-1 sm:text-[11px]">
                                        <VideoOff className="h-3 w-3" />
                                        <span className="hidden sm:inline">
                                            Cam Off
                                        </span>
                                    </span>
                                )}
                            </div>

                            {/* 1-Tap Safety Blur Toggle (Top-Right of Stranger Cam) */}
                            {status === 'connected' && !partnerCameraOff && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setIsRemoteBlurred((prev) => !prev)
                                    }
                                    aria-label={
                                        isRemoteBlurred
                                            ? 'Unblur stranger video'
                                            : 'Blur stranger video'
                                    }
                                    title={
                                        isRemoteBlurred
                                            ? 'Show video'
                                            : 'Instant safety blur'
                                    }
                                    className={`chikata-btn absolute top-2 right-2 z-20 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-black uppercase sm:top-3 sm:right-3 sm:text-[11px] ${
                                        isRemoteBlurred
                                            ? 'bg-[#FBE37A] text-[#1A1D1A]'
                                            : 'bg-[#FFFDF5]/90 text-[#1A1D1A]'
                                    }`}
                                >
                                    {isRemoteBlurred ? (
                                        <Eye
                                            className="h-3.5 w-3.5"
                                            strokeWidth={2.5}
                                        />
                                    ) : (
                                        <EyeOff
                                            className="h-3.5 w-3.5"
                                            strokeWidth={2.5}
                                        />
                                    )}
                                    <span className="hidden sm:inline">
                                        {isRemoteBlurred ? 'Show' : 'Blur'}
                                    </span>
                                </button>
                            )}

                            <video
                                ref={remoteVideoRef}
                                autoPlay
                                playsInline
                                onLoadedData={(e) => {
                                    if (e.currentTarget.videoWidth > 0) {
                                        setIsRemoteVideoReady(true);
                                    }
                                }}
                                onCanPlay={(e) => {
                                    if (e.currentTarget.videoWidth > 0) {
                                        setIsRemoteVideoReady(true);
                                    }
                                }}
                                onResize={(e) => {
                                    if (e.currentTarget.videoWidth > 0) {
                                        setIsRemoteVideoReady(true);
                                    }
                                }}
                                onPlaying={() => {
                                    setIsRemoteVideoReady(true);
                                    setRemotePlayBlocked(false);
                                }}
                                onWaiting={() => setIsRemoteVideoReady(false)}
                                onEmptied={() => setIsRemoteVideoReady(false)}
                                className={`absolute inset-0 h-full w-full transition-all duration-200 ${
                                    isWideFit
                                        ? 'object-contain'
                                        : 'object-cover'
                                } ${
                                    isRemoteBlurred ? 'scale-105 blur-2xl' : ''
                                } ${
                                    remoteStream &&
                                    !partnerCameraOff &&
                                    isRemoteVideoReady
                                        ? 'opacity-100'
                                        : 'opacity-0'
                                }`}
                            />

                            {/* iOS Safari Autoplay Unlock Prompt */}
                            {status === 'connected' &&
                                !partnerCameraOff &&
                                remotePlayBlocked && (
                                    <div className="chikata-paper absolute inset-0 z-15 flex flex-col items-center justify-center gap-3 bg-[#FDF6E3]/95 p-6 text-center text-[#1A1D1A]">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const v =
                                                    remoteVideoRef.current;
                                                if (v) {
                                                    void v
                                                        .play()
                                                        .then(() => {
                                                            setRemotePlayBlocked(
                                                                false,
                                                            );
                                                            setIsRemoteVideoReady(
                                                                true,
                                                            );
                                                        })
                                                        .catch(() => {});
                                                }
                                            }}
                                            className="chikata-btn inline-flex items-center gap-2 rounded-2xl bg-[#9BE7B8] px-5 py-3 text-xs font-black text-[#1A1D1A] uppercase"
                                        >
                                            <Play
                                                className="h-4 w-4"
                                                strokeWidth={2.5}
                                            />
                                            <span>Tap to Play Video</span>
                                        </button>
                                    </div>
                                )}

                            {/* Blurred Safety Shield Overlay */}
                            {status === 'connected' &&
                                !partnerCameraOff &&
                                isRemoteBlurred && (
                                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-[#1A1D1A]/25 p-4 text-center">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setIsRemoteBlurred(false)
                                            }
                                            className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FFFDF5] px-3.5 py-2 text-xs font-black text-[#1A1D1A] uppercase"
                                        >
                                            <Eye
                                                className="h-3.5 w-3.5"
                                                strokeWidth={2.5}
                                            />
                                            <span>Video Blurred · Tap to Show</span>
                                        </button>
                                    </div>
                                )}

                            {/* Partner Video Buffering / Decoding Loader */}
                            {status === 'connected' &&
                                !partnerCameraOff &&
                                !isRemoteVideoReady && (
                                    <div className="chikata-paper absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#FDF6E3] p-6 text-center text-[#1A1D1A]">
                                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#A8DCFF] shadow-[4px_4px_0_#1A1D1A]">
                                            <Loader2 className="h-7 w-7 animate-spin text-[#1A1D1A]" />
                                        </div>
                                        <p className="text-sm font-extrabold text-[#1A1D1A]">
                                            Loading video...
                                        </p>
                                    </div>
                                )}

                            {/* Partner Camera Off Paper State */}
                            {status === 'connected' && partnerCameraOff && (
                                <div className="chikata-paper absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#FDF6E3] p-6 text-center text-[#1A1D1A]">
                                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#FFD6E8] shadow-[4px_4px_0_#1A1D1A]">
                                        <VideoOff
                                            className="h-7 w-7 text-[#1A1D1A]"
                                            strokeWidth={2.5}
                                        />
                                    </div>
                                    <span className="text-xs font-extrabold uppercase">
                                        {partner
                                            ? `${partner.nickname}'s Camera is Off`
                                            : 'Camera Off'}
                                    </span>
                                </div>
                            )}

                            {/* Ready / Searching / Connecting / Disconnected Full-Panel Paper State */}
                            {status !== 'connected' && (
                                <div className="chikata-paper absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#FDF6E3] p-6 text-center">
                                    {status === 'ready' ? (
                                        <>
                                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#9BE7B8] shadow-[4px_4px_0_#1A1D1A]">
                                                <Play
                                                    className="h-7 w-7 translate-x-0.5 text-[#1A1D1A]"
                                                    strokeWidth={2.5}
                                                />
                                            </div>
                                            <p className="text-sm font-extrabold text-[#1A1D1A]">
                                                Ready to meet someone?
                                            </p>
                                            <button
                                                type="button"
                                                onClick={onStartMatch}
                                                className="chikata-btn inline-flex items-center gap-2 rounded-xl bg-[#9BE7B8] px-5 py-2.5 text-xs font-black tracking-wide text-[#1A1D1A] uppercase"
                                            >
                                                <Play
                                                    className="h-3.5 w-3.5"
                                                    strokeWidth={2.5}
                                                />
                                                Start
                                            </button>
                                        </>
                                    ) : status === 'disconnected' ? (
                                        <>
                                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#FFD6E8] shadow-[4px_4px_0_#1A1D1A]">
                                                <UserX className="h-7 w-7 text-[#1A1D1A]" />
                                            </div>
                                            <p className="text-sm font-extrabold text-[#1A1D1A]">
                                                Stranger disconnected — finding
                                                next match...
                                            </p>
                                            <button
                                                type="button"
                                                onClick={onNext}
                                                className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FBE37A] px-4 py-2 text-xs font-extrabold uppercase"
                                            >
                                                <SkipForward className="h-3.5 w-3.5" />
                                                Find Next
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <div className="relative flex h-16 w-16 items-center justify-center">
                                                <span className="absolute inset-0 animate-ping rounded-2xl bg-[#9BE7B8]/55" />
                                                <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#9BE7B8] shadow-[4px_4px_0_#1A1D1A]">
                                                    <Loader2 className="h-7 w-7 animate-spin text-[#1A1D1A]" />
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-center gap-1">
                                                <p className="text-sm font-black text-[#1A1D1A]">
                                                    {status === 'connecting'
                                                        ? connectionDetail
                                                        : 'Searching for a match...'}
                                                </p>
                                                <span className="rounded-full border border-[#1A1D1A]/20 bg-[#FFFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#1A1D1A]/65">
                                                    {Math.max(1, onlineCount)}{' '}
                                                    online right now
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </section>

                        {/* Right / Bottom Panel: Local (You) Camera */}
                        <section
                            className={`relative min-h-0 min-w-0 overflow-hidden rounded-2xl border-2 bg-[#18221D] shadow-[4px_4px_0_#1A1D1A] transition-shadow sm:rounded-3xl sm:shadow-[5px_5px_0_#1A1D1A] ${
                                isLocalSpeaking && !isMuted
                                    ? 'border-[#9BE7B8] ring-2 ring-[#9BE7B8]/80'
                                    : 'border-[#1A1D1A]'
                            }`}
                        >
                            {/* Corner Name Tag */}
                            <div className="pointer-events-none absolute top-2 left-2 z-20 flex items-center gap-1.5 sm:top-3 sm:left-3 sm:gap-2">
                                <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#FBE37A] px-2 py-0.5 text-[10px] font-black tracking-wide uppercase shadow-[2px_2px_0_#1A1D1A] sm:px-2.5 sm:py-1 sm:text-xs">
                                    You
                                </span>
                                {isMuted ? (
                                    <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1A1D1A] bg-[#E84C3D] px-1.5 py-0.5 text-[10px] font-extrabold text-[#FFFDF5] shadow-[2px_2px_0_#1A1D1A] sm:px-2 sm:py-1 sm:text-[11px]">
                                        <MicOff className="h-3 w-3" />
                                        <span className="hidden sm:inline">
                                            Muted
                                        </span>
                                    </span>
                                ) : (
                                    isLocalSpeaking && (
                                        <span
                                            aria-label="You are speaking"
                                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#1A1D1A] bg-[#9BE7B8] px-1.5 py-0.5 text-[10px] font-black text-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A] sm:px-2 sm:py-1 sm:text-[11px]"
                                        >
                                            <Mic
                                                className="h-3 w-3 animate-pulse"
                                                strokeWidth={2.75}
                                            />
                                            <span className="flex items-end gap-0.5">
                                                <span className="h-2 w-0.5 animate-bounce rounded-full bg-[var(--chikata-primary)]" />
                                                <span className="h-3 w-0.5 animate-bounce rounded-full bg-[var(--chikata-primary)] [animation-delay:120ms]" />
                                                <span className="h-2 w-0.5 animate-bounce rounded-full bg-[var(--chikata-primary)] [animation-delay:240ms]" />
                                            </span>
                                        </span>
                                    )
                                )}
                            </div>

                            {/* Wide / Fill Camera Fit Toggle (Top-Right of Local Cam) */}
                            <button
                                type="button"
                                onClick={() => setIsWideFit((prev) => !prev)}
                                title={
                                    isWideFit
                                        ? 'Switch to Fill view'
                                        : 'Switch to Wide uncropped view'
                                }
                                className="chikata-btn absolute top-2 right-2 z-20 inline-flex items-center gap-1 rounded-lg bg-[#FFFDF5]/90 px-2 py-0.5 text-[10px] font-black text-[#1A1D1A] uppercase sm:top-3 sm:right-3 sm:py-1"
                            >
                                <span>{isWideFit ? 'Wide' : 'Fill'}</span>
                            </button>

                            <video
                                ref={localVideoRef}
                                autoPlay
                                muted
                                playsInline
                                onLoadedData={(e) => {
                                    if (e.currentTarget.videoWidth > 0) {
                                        setIsLocalVideoReady(true);
                                    }
                                }}
                                onPlaying={() => setIsLocalVideoReady(true)}
                                onEmptied={() => setIsLocalVideoReady(false)}
                                className={`absolute inset-0 h-full w-full -scale-x-100 transition-opacity duration-200 ${
                                    isWideFit
                                        ? 'object-contain'
                                        : 'object-cover'
                                } ${
                                    isCameraOff
                                        ? 'hidden'
                                        : isLocalVideoReady
                                          ? 'block opacity-100'
                                          : 'block opacity-0'
                                }`}
                            />

                            {!isCameraOff && !isLocalVideoReady && (
                                <div className="chikata-paper absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#FDF6E3] text-[#1A1D1A]">
                                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#FBE37A] shadow-[4px_4px_0_#1A1D1A]">
                                        <Loader2 className="h-7 w-7 animate-spin text-[#1A1D1A]" />
                                    </div>
                                    <span className="text-xs font-extrabold uppercase">
                                        Starting camera...
                                    </span>
                                </div>
                            )}

                            {isCameraOff && (
                                <div className="chikata-paper absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#FDF6E3] p-4 text-center text-[#1A1D1A]">
                                    {camCountdown !== null ? (
                                        <>
                                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#FBE37A] text-2xl font-black shadow-[4px_4px_0_#1A1D1A]">
                                                {camCountdown}
                                            </div>
                                            <span className="text-xs font-extrabold uppercase">
                                                Turning camera on in{' '}
                                                {camCountdown}s...
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setCamCountdown(null)
                                                }
                                                className="chikata-btn rounded-xl bg-[#E84C3D] px-4 py-1.5 text-xs font-black text-[#FFFDF5] uppercase"
                                            >
                                                Cancel
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#A8DCFF] shadow-[4px_4px_0_#1A1D1A]">
                                                <VideoOff className="h-7 w-7 text-[#1A1D1A]" />
                                            </div>
                                            <span className="text-xs font-extrabold uppercase">
                                                Camera Off
                                            </span>
                                        </>
                                    )}
                                </div>
                            )}
                        </section>
                    </div>

                    {/* Games Hub Panel — Full Mode by default across phones, tablets & desktop */}
                    {status === 'connected' && rps.isOpen && (
                        <div className="flex min-h-0 grow items-stretch justify-center overflow-hidden">
                            <Suspense
                                fallback={
                                    <div className="chikata-panel chikata-paper flex h-40 w-full items-center justify-center gap-2 rounded-3xl bg-[#FFFDF5] text-xs font-black text-[#1A1D1A] uppercase">
                                        <Loader2 className="h-4 w-4 animate-spin text-[var(--chikata-primary)]" />
                                        <span>Loading Games...</span>
                                    </div>
                                }
                            >
                                <GameHub
                                    activeGame={activeGame}
                                    partnerInvitedGame={partnerInvitedGame}
                                    topGame={topGame}
                                    isExpanded
                                    rps={rps}
                                    ttt={ttt}
                                    tod={tod}
                                    chess={chess}
                                    henyo={henyo}
                                    c4={c4}
                                    wyr={wyr}
                                    flag={flag}
                                    mem={mem}
                                    partnerNickname={partner?.nickname ?? null}
                                    onSelectGame={onSelectGame}
                                    onToggleExpand={onToggleGamesExpanded}
                                    onPickRps={onPickRps}
                                    onNextRpsRound={onNextRpsRound}
                                    onPlayTtt={onPlayTtt}
                                    onResetTtt={onResetTtt}
                                    onDrawTod={onDrawTod}
                                    onPlayChess={onPlayChess}
                                    onResetChess={onResetChess}
                                    onDrawHenyo={onDrawHenyo}
                                    onMarkHenyoCorrect={onMarkHenyoCorrect}
                                    onSwapHenyo={onSwapHenyo}
                                    onPlayC4={onPlayC4}
                                    onResetC4={onResetC4}
                                    onPickWyr={onPickWyr}
                                    onNextWyr={onNextWyr}
                                    onPickFlag={onPickFlag}
                                    onNextFlag={onNextFlag}
                                    onFlipMemory={onFlipMemory}
                                    onResetMemory={onResetMemory}
                                    onClose={onToggleRps}
                                />
                            </Suspense>
                        </div>
                    )}
                </div>

                {/* Bottom Playable Control Dock — zero horizontal clipping on 320px+ phones & tablets */}
                <div className="flex shrink-0 justify-center pt-0.5">
                    <div className="chikata-paper relative flex max-w-full items-center gap-1 rounded-2xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-2 pt-1.5 pb-2 shadow-[4px_4px_0_#1A1D1A] sm:gap-2.5 sm:rounded-3xl sm:px-3.5 sm:pt-2.5 sm:pb-3 sm:shadow-[6px_6px_0_#1A1D1A] md:gap-3">
                        {status === 'ready' ? (
                            <button
                                type="button"
                                onClick={onStartMatch}
                                className="chikata-btn inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-[#9BE7B8] px-2.5 text-[11px] font-black tracking-wide text-[#1A1D1A] uppercase sm:h-11 sm:gap-2 sm:px-5 sm:text-sm"
                            >
                                <Play
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={2.5}
                                />
                                <span>Start</span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={onNext}
                                className="chikata-btn inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-[#FBE37A] px-2.5 text-[11px] font-black tracking-wide text-[#1A1D1A] uppercase sm:h-11 sm:gap-2 sm:px-5 sm:text-sm"
                            >
                                <SkipForward
                                    className="h-4 w-4 shrink-0"
                                    strokeWidth={2.5}
                                />
                                <span>Next</span>
                            </button>
                        )}

                        <div
                            aria-hidden="true"
                            className="hidden h-7 w-0.5 rounded-full bg-[#1A1D1A]/15 sm:block"
                        />

                        <button
                            type="button"
                            onClick={onToggleMute}
                            aria-label={isMuted ? 'Unmute' : 'Mute'}
                            title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
                            className={`chikata-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#1A1D1A] sm:h-11 sm:w-11 ${
                                isMuted ? 'bg-[#FFD6E8]' : 'bg-[#9BE7B8]'
                            }`}
                        >
                            {isMuted ? (
                                <MicOff
                                    className="h-4 w-4 sm:h-5 sm:w-5"
                                    strokeWidth={2.5}
                                />
                            ) : (
                                <Mic
                                    className="h-4 w-4 sm:h-5 sm:w-5"
                                    strokeWidth={2.5}
                                />
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={handleSafeToggleCamera}
                            aria-label={
                                camCountdown !== null
                                    ? 'Cancel turning camera on'
                                    : isCameraOff
                                      ? 'Turn camera on'
                                      : 'Turn camera off'
                            }
                            title={
                                camCountdown !== null
                                    ? `Turning on in ${camCountdown}s (tap to cancel)`
                                    : isCameraOff
                                      ? 'Turn Camera On (3s delay)'
                                      : 'Turn Camera Off'
                            }
                            className={`chikata-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#1A1D1A] sm:h-11 sm:w-11 ${
                                camCountdown !== null
                                    ? 'bg-[#FBE37A]'
                                    : isCameraOff
                                      ? 'bg-[#FFD6E8]'
                                      : 'bg-[#9BE7B8]'
                            }`}
                        >
                            {camCountdown !== null ? (
                                <span className="text-sm font-black">
                                    {camCountdown}
                                </span>
                            ) : isCameraOff ? (
                                <VideoOff
                                    className="h-4 w-4 sm:h-5 sm:w-5"
                                    strokeWidth={2.5}
                                />
                            ) : (
                                <Video
                                    className="h-4 w-4 sm:h-5 sm:w-5"
                                    strokeWidth={2.5}
                                />
                            )}
                        </button>

                        <div className="relative">
                            {rps.hasChallenge && !rps.isOpen && (
                                <button
                                    type="button"
                                    onClick={onToggleRps}
                                    className="chikata-btn absolute -top-11 left-1/2 z-30 flex -translate-x-1/2 animate-bounce items-center gap-1.5 rounded-xl bg-[#E84C3D] px-2.5 py-1 text-[10px] font-black whitespace-nowrap text-[#FFFDF5] uppercase sm:-top-12 sm:px-3 sm:text-[11px]"
                                >
                                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#FBE37A]" />
                                    <span className="max-w-44 truncate sm:max-w-60">
                                        {partner?.nickname ?? 'Stranger'}:{' '}
                                        {GAME_NAMES[activeGame]}!
                                    </span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={onToggleRps}
                                disabled={status !== 'connected'}
                                aria-label="Play Games"
                                title={
                                    rps.hasChallenge && !rps.isOpen
                                        ? `${partner?.nickname ?? 'Stranger'} picked ${GAME_NAMES[activeGame]}`
                                        : 'Play Games'
                                }
                                className={`chikata-btn relative inline-flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl text-xs font-black tracking-wide uppercase disabled:cursor-not-allowed disabled:opacity-40 sm:h-11 sm:w-auto sm:px-4 sm:text-sm ${
                                    rps.isOpen
                                        ? 'bg-[#FBE37A] text-[#1A1D1A]'
                                        : rps.hasChallenge
                                          ? 'bg-[#E84C3D] text-[#FFFDF5]'
                                          : 'bg-[#A8DCFF] text-[#1A1D1A]'
                                }`}
                            >
                                <Gamepad2
                                    className="h-4 w-4 shrink-0 sm:h-5 sm:w-5"
                                    strokeWidth={2.5}
                                />
                                <span className="hidden sm:inline">Games</span>
                                {rps.hasChallenge && !rps.isOpen && (
                                    <span className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 animate-ping rounded-full bg-[#FBE37A]" />
                                )}
                                {rps.hasChallenge && !rps.isOpen && (
                                    <span className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#1A1D1A] bg-[#FBE37A]" />
                                )}
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={toggleChat}
                            aria-label={chatOpen ? 'Minimize chat' : 'Open chat'}
                            title={chatOpen ? 'Minimize chat' : 'Open chat'}
                            className={`chikata-btn relative inline-flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl text-xs font-black tracking-wide text-[#1A1D1A] uppercase sm:h-11 sm:w-auto sm:px-4 sm:text-sm ${
                                chatOpen ? 'bg-[#FBE37A]' : 'bg-[#FDF6E3]'
                            }`}
                        >
                            <MessageSquare
                                className="h-4 w-4 shrink-0 sm:h-5 sm:w-5"
                                strokeWidth={2.5}
                            />
                            <span className="hidden sm:inline">Chat</span>
                            {unreadCount > 0 && (
                                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-[#1A1D1A] bg-[#E84C3D] px-1 text-[9px] font-black text-white">
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        <div
                            aria-hidden="true"
                            className="hidden h-7 w-0.5 rounded-full bg-[#1A1D1A]/15 sm:block"
                        />

                        <button
                            type="button"
                            onClick={onPause}
                            disabled={status === 'ready'}
                            aria-label="Stop"
                            title="Stop searching / end call"
                            className="chikata-btn inline-flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#E84C3D] text-xs font-black tracking-wide text-[#FFFDF5] uppercase disabled:cursor-not-allowed disabled:opacity-45 sm:h-11 sm:w-auto sm:gap-2 sm:px-5 sm:text-sm"
                        >
                            <Square
                                className="h-3.5 w-3.5 shrink-0 fill-current"
                                strokeWidth={2.5}
                            />
                            <span className="hidden sm:inline">Stop</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Desktop Chat Sidebar (closed by default; opens when Chat button is clicked) */}
            {chatOpen && (
                <div className="relative z-10 hidden h-full w-80 shrink-0 lg:block xl:w-96">
                    <ChatBox
                        messages={messages}
                        status={status}
                        partnerNickname={partner?.nickname ?? null}
                        partnerTyping={partnerTyping}
                        onSend={onSendMessage}
                        onTyping={onTyping}
                        onCloseMobile={() => setChatOpen(false)}
                    />
                </div>
            )}

            {/* Mobile & Tablet Chat Bottom Sheet (keeps top video visible while chatting) */}
            {chatOpen && (
                <div
                    className="fixed inset-0 z-30 flex items-end justify-center bg-black/45 lg:hidden"
                    onClick={() => setChatOpen(false)}
                >
                    <div
                        className="h-[62dvh] w-full md:max-w-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <ChatBox
                            messages={messages}
                            status={status}
                            partnerNickname={partner?.nickname ?? null}
                            partnerTyping={partnerTyping}
                            onSend={onSendMessage}
                            onTyping={onTyping}
                            onCloseMobile={() => setChatOpen(false)}
                        />
                    </div>
                </div>
            )}
            {/* Camera Flash Effect */}
            {selfieFlash && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none fixed inset-0 z-40 bg-white/85"
                />
            )}

            {/* Duo Selfie Polaroid Preview Modal */}
            {selfieDataUrl && (
                <div
                    className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
                    onClick={() => setSelfieDataUrl(null)}
                >
                    <div
                        className="chikata-paper chikata-panel relative flex w-full max-w-xl flex-col gap-3 rounded-3xl bg-[#FFFDF5] p-4 text-[#1A1D1A]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-black tracking-wide uppercase">
                                Duo Selfie
                            </span>
                            <button
                                type="button"
                                onClick={() => setSelfieDataUrl(null)}
                                aria-label="Close preview"
                                className="rounded-lg border-2 border-[#1A1D1A] bg-[#FFD6E8] p-1"
                            >
                                <X className="h-4 w-4" strokeWidth={2.5} />
                            </button>
                        </div>

                        <img
                            src={selfieDataUrl}
                            alt="Chikata duo selfie"
                            className="w-full rounded-2xl border-2 border-[#1A1D1A]"
                        />

                        {selfieSaved && (
                            <div
                                role="status"
                                className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#1A1D1A] bg-[#9BE7B8] px-3 py-2 text-xs font-black text-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A]"
                            >
                                <Check className="h-4 w-4 shrink-0" strokeWidth={3} />
                                <span>Selfie successfully saved!</span>
                            </div>
                        )}

                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setSelfieDataUrl(null)}
                                className="chikata-btn rounded-xl bg-[#FDF6E3] px-4 py-2 text-xs font-black uppercase"
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                onClick={handleDownloadSelfie}
                                className={`chikata-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black uppercase ${
                                    selfieSaved ? 'bg-[#FBE37A]' : 'bg-[#9BE7B8]'
                                }`}
                            >
                                {selfieSaved ? (
                                    <Check
                                        className="h-4 w-4"
                                        strokeWidth={2.75}
                                    />
                                ) : (
                                    <Download
                                        className="h-4 w-4"
                                        strokeWidth={2.5}
                                    />
                                )}
                                <span>
                                    {selfieSaved ? 'Saved!' : 'Save Photo'}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
