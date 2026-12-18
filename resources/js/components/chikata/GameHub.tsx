import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Crown,
    Flame,
    Gamepad2,
    Grid3X3,
    Hand,
    Maximize2,
    Minimize2,
    RotateCcw,
    Sparkles,
    X,
    Zap,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
    ChaseState,
    ChessState,
    GameType,
    RpsChoice,
    RpsState,
    TodState,
    TttState,
} from '@/hooks/use-chikata-webrtc';
import { getLegalChessMoves, PIECE_GLYPHS } from '@/lib/chikata-chess';

interface GameHubProps {
    activeGame: GameType;
    isExpanded: boolean;
    rps: RpsState;
    ttt: TttState;
    tod: TodState;
    chase: ChaseState;
    chess: ChessState;
    partnerNickname: string | null;
    onSelectGame: (game: GameType) => void;
    onToggleExpand: () => void;
    onPickRps: (choice: RpsChoice) => void;
    onNextRpsRound: () => void;
    onPlayTtt: (cellIdx: number) => void;
    onResetTtt: () => void;
    onDrawTod: (mode: 'truth' | 'dare', prompt: string) => void;
    onMoveChase: (targetCell: number) => void;
    onResetChase: () => void;
    onPlayChess: (from: number, to: number) => void;
    onResetChess: () => void;
    onClose: () => void;
}

const TRUTHS = [
    'Kinsa imong last crush? First letter lang!',
    'Unsay pinaka-nakakahiya nimo nga experience?',
    'Unsay secret talent nimo nga gamay ra nakabalo?',
    'Naka-ghost na ba ka og someone? Ngano?',
    'Unsay pinaka-weird nga food combo nga lami para nimo?',
    'Kinsa ang last person nga gi-search nimo sa social media?',
    'Unsay pinaka-dako nimo nga red flag?',
    'If makabalik ka sa past, unsang adlawa imong balikan?',
    'Unsay pinaka-dugay nimo nga pagka-late ug unsay rason?',
    'Naka-stalk na ba ka sa imong ex lately? Honest answer!',
    'Unsay song nga guilty pleasure nimo pero di ka mo-angkon?',
    'Kinsa imong celebrity crush karon?',
    'Unsay pinaka-mahal nga impulse buy nimo nga gi-regret nimo?',
    'Naka-send na ba ka og message sa wrong person? Unsay sulod?',
    'Unsay imong biggest green flag?',
    'Unsay first impression nimo nako pag-appear sa akong cam?',
    'If makadaog kag 1 million pesos ugma, unsay una nimong paliton?',
    'Unsay pinaka-dugay nimo nga wala nakatulog ug ngano?',
    'Naka-pretend na ba ka nga busy para lang dili mo-reply?',
    'Unsay pinaka-sweet nga gibuhat sa usa ka tao para nimo?',
    'Unsay pinaka-dili nimo malimtan nga late-night chika?',
    'Love at first sight or slow burn?',
    'Unsay habit nimo nga gusto nimo i-change this year?',
    'If mag-movie about sa imong life, unsay title?',
];

const DARES = [
    'Kanta og 10 seconds sa imong favorite OPM song!',
    'Pakita sa cam ang pinaka-duol nga butang nimo karon!',
    'Pag-pose og pinaka-wacky nga face for 5 seconds!',
    'Isulti og "Chikata" gamit imong best radio DJ voice!',
    'Sayaw og 5 seconds bisan lingkod lang!',
    'Pag-thumbs up gamit imong ilong o siko sa cam!',
    'I-rate ang imong current mood from 1-10 gamit facial expression lang!',
    'Mag-act nga murag vlogger nga nag-intro for 5 seconds!',
    'I-compliment ko in 3 different ways in 10 seconds!',
    'Mag-finger heart sa cam while doing your cutest smile!',
    'Isulti imong nickname backwards as fast as you can!',
    'Mag-acting nga murag artista sa teleserye nga nag-drama for 5 seconds!',
    'I-balance og 5 seconds ang bisan unsang gamay nga butang sa imong kamot!',
    'Mag-beatbox o mag-hum og sikat nga TikTok sound for 5 seconds!',
    'Pakita imong best "model pose" sa cam for 5 seconds!',
    'Sulti og tongue twister 3 times fast: "Minekaniko ni Moniko ang makina!"',
    'Mag-slow motion wave sa camera for 5 seconds!',
    'I-describe imong adlaw karon using ONLY hand gestures (no talking)!',
    'Mag-wink gamit ang left eye then right eye!',
    'I-announce imong favorite food nga murag news anchor!',
    'Mag-rockstar air guitar solo for 5 seconds!',
    'I-spell imong name sa hangin gamit imong tudlo!',
    'Mag-pose og peace sign tapos i-freeze for 5 seconds!',
    'Hatagi ko og 10/10 movie trailer voiceover para sa "Chikata"!',
];

function HandIcon({
    choice,
    className = 'h-7 w-7',
}: {
    choice: RpsChoice;
    className?: string;
}) {
    if (choice === 'rock') {
        return (
            <svg
                viewBox="0 0 32 32"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={className}
            >
                <path d="M9 14V11a2 2 0 0 1 4 0v2" />
                <path d="M13 13v-3a2 2 0 0 1 4 0v3" />
                <path d="M17 13v-2.5a2 2 0 0 1 4 0V14" />
                <path d="M21 13.5a2 2 0 0 1 4 0V19a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8v-3.5a2 2 0 0 1 2-2h2" />
                <path d="M11 17h6" />
            </svg>
        );
    }

    if (choice === 'paper') {
        return (
            <svg
                viewBox="0 0 32 32"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={className}
            >
                <path d="M10 15V7.5a1.8 1.8 0 0 1 3.6 0V14" />
                <path d="M13.6 14V5.5a1.8 1.8 0 0 1 3.6 0V14" />
                <path d="M17.2 14V6.8a1.8 1.8 0 0 1 3.6 0V15" />
                <path d="M20.8 15V10a1.8 1.8 0 0 1 3.6 0v9a8 8 0 0 1-8 8h-1.8a7.6 7.6 0 0 1-7.6-7.6V14a1.8 1.8 0 0 1 3-1.3" />
            </svg>
        );
    }

    return (
        <svg
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <path d="M11.5 15 9.2 6.5a1.9 1.9 0 0 1 3.6-1L15 14" />
            <path d="M16 14 18.2 5.5a1.9 1.9 0 0 1 3.7 1L19.5 15" />
            <path d="M19.5 15a2 2 0 0 1 3.5 1.3V19a8 8 0 0 1-8 8h-1a7.5 7.5 0 0 1-7.5-7.5v-3A2 2 0 0 1 9 14.7l2.5.8" />
        </svg>
    );
}

const RPS_CHOICES: { value: RpsChoice; label: string; bg: string }[] = [
    { value: 'rock', label: 'Rock', bg: 'bg-[#FBE37A]' },
    { value: 'paper', label: 'Paper', bg: 'bg-[#A8DCFF]' },
    { value: 'scissors', label: 'Scissors', bg: 'bg-[#FFD6E8]' },
];

function getRpsOutcome(mine: RpsChoice, theirs: RpsChoice) {
    if (mine === theirs) {
        return { text: 'DRAW!', bg: 'bg-[#FBE37A]' };
    }
    if (
        (mine === 'rock' && theirs === 'scissors') ||
        (mine === 'paper' && theirs === 'rock') ||
        (mine === 'scissors' && theirs === 'paper')
    ) {
        return { text: 'YOU WIN!', bg: 'bg-[#9BE7B8]' };
    }
    return { text: 'YOU LOSE!', bg: 'bg-[#FFD6E8]' };
}

export default function GameHub({
    activeGame,
    isExpanded,
    rps,
    ttt,
    tod,
    chase,
    chess,
    partnerNickname,
    onSelectGame,
    onToggleExpand,
    onPickRps,
    onNextRpsRound,
    onPlayTtt,
    onResetTtt,
    onDrawTod,
    onMoveChase,
    onResetChase,
    onPlayChess,
    onResetChess,
    onClose,
}: GameHubProps) {
    const recentTodRef = useRef<string[]>([]);
    const [todCooldown, setTodCooldown] = useState(0);
    const [chaseTimeLeft, setChaseTimeLeft] = useState(20);
    const [selectedChessSq, setSelectedChessSq] = useState<number | null>(null);
    const partnerLabel = partnerNickname ?? 'Stranger';

    const chessLegalTargets =
        selectedChessSq !== null &&
        chess.winner === null &&
        chess.turn === chess.myColor &&
        chess.board[selectedChessSq]?.color === chess.myColor
            ? getLegalChessMoves(chess.board, selectedChessSq)
            : [];

    const handleChessSquareClick = (sqIdx: number) => {
        if (chess.winner !== null || chess.turn !== chess.myColor) {
            return;
        }

        if (selectedChessSq !== null && chessLegalTargets.includes(sqIdx)) {
            onPlayChess(selectedChessSq, sqIdx);
            setSelectedChessSq(null);
            return;
        }

        if (chess.board[sqIdx]?.color === chess.myColor) {
            setSelectedChessSq((prev) => (prev === sqIdx ? null : sqIdx));
        } else {
            setSelectedChessSq(null);
        }
    };

    const stepChase = useCallback(
        (dRow: number, dCol: number) => {
            if (chase.winner !== null) {
                return;
            }
            const curRow = Math.floor(chase.myPos / 7);
            const curCol = chase.myPos % 7;
            const nextRow = curRow + dRow;
            const nextCol = curCol + dCol;
            if (nextRow < 0 || nextRow >= 5 || nextCol < 0 || nextCol >= 7) {
                return;
            }
            onMoveChase(nextRow * 7 + nextCol);
        },
        [chase.myPos, chase.winner, onMoveChase],
    );

    // Live 20s timer display for Chase
    useEffect(() => {
        if (!chase.startedAt || chase.winner !== null) {
            setChaseTimeLeft(chase.startedAt ? 0 : 20);
            return;
        }

        const updateTimer = () => {
            const left = Math.ceil(
                (chase.startedAt! + 20000 - Date.now()) / 1000,
            );
            setChaseTimeLeft(Math.max(0, left));
        };

        updateTimer();
        const timer = window.setInterval(updateTimer, 200);
        return () => window.clearInterval(timer);
    }, [chase.startedAt, chase.winner]);

    // Arrow keys & WASD controls when Chase tab is active
    useEffect(() => {
        if (activeGame !== 'chase') {
            return;
        }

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

            if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
                event.preventDefault();
                stepChase(-1, 0);
            } else if (
                event.key === 'ArrowDown' ||
                event.key === 's' ||
                event.key === 'S'
            ) {
                event.preventDefault();
                stepChase(1, 0);
            } else if (
                event.key === 'ArrowLeft' ||
                event.key === 'a' ||
                event.key === 'A'
            ) {
                event.preventDefault();
                stepChase(0, -1);
            } else if (
                event.key === 'ArrowRight' ||
                event.key === 'd' ||
                event.key === 'D'
            ) {
                event.preventDefault();
                stepChase(0, 1);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeGame, stepChase]);

    useEffect(() => {
        const updateRemaining = () => {
            const remaining = Math.ceil(
                (tod.cooldownUntil - Date.now()) / 1000,
            );
            setTodCooldown(remaining > 0 ? remaining : 0);
        };

        updateRemaining();

        if (tod.cooldownUntil <= Date.now()) {
            return;
        }

        const timer = window.setInterval(updateRemaining, 250);
        return () => window.clearInterval(timer);
    }, [tod.cooldownUntil]);

    const handleDrawTod = (mode: 'truth' | 'dare') => {
        if (todCooldown > 0) {
            return;
        }

        const list = mode === 'truth' ? TRUTHS : DARES;
        const pool = list.filter((item) => !recentTodRef.current.includes(item));
        const source = pool.length > 0 ? pool : list;
        const chosen = source[Math.floor(Math.random() * source.length)];

        recentTodRef.current = [...recentTodRef.current.slice(-7), chosen];
        onDrawTod(mode, chosen);
    };

    const bothRpsPicked = rps.myChoice !== null && rps.partnerChoice !== null;
    const rpsOutcome = bothRpsPicked
        ? getRpsOutcome(rps.myChoice!, rps.partnerChoice!)
        : null;

    return (
        <div
            className={`chikata-panel chikata-panel-in relative mx-auto flex w-full flex-col overflow-hidden rounded-3xl bg-[#FFFDF5] text-[#1A1D1A] transition-all duration-200 ${
                isExpanded ? 'h-full' : 'max-w-md'
            }`}
        >
            {/* Orchard-Green Cartoon Paper Header Strip */}
            <div className="chikata-dots flex flex-col gap-2 border-b-2 border-[#1A1D1A] bg-[#0F7A4D] px-3 py-2.5 sm:px-4">
                <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-2.5 py-1 text-[11px] font-black tracking-wide text-[#1A1D1A] uppercase shadow-[2px_2px_0_#1A1D1A]">
                        <Gamepad2
                            className="h-3.5 w-3.5 text-[#0F7A4D]"
                            strokeWidth={2.5}
                        />
                        <span>Games</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={onToggleExpand}
                            aria-label={
                                isExpanded
                                    ? 'Minimize games'
                                    : 'Full view games'
                            }
                            title={
                                isExpanded
                                    ? 'Minimize Games'
                                    : 'Full View Games (syncs both users)'
                            }
                            className="chikata-btn inline-flex h-7 items-center gap-1 rounded-xl bg-[#FBE37A] px-2 text-[10px] font-black text-[#1A1D1A] uppercase"
                        >
                            {isExpanded ? (
                                <Minimize2
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2.5}
                                />
                            ) : (
                                <Maximize2
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2.5}
                                />
                            )}
                            <span>{isExpanded ? 'Mini' : 'Full'}</span>
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close games"
                            className="chikata-btn flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FFD6E8] text-[#1A1D1A]"
                        >
                            <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                        </button>
                    </div>
                </div>

                {/* Aligned 5-Game Switcher Row */}
                <div className="grid grid-cols-5 gap-1.5">
                    <button
                        type="button"
                        onClick={() => onSelectGame('rps')}
                        className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-[#1A1D1A] px-1 py-1.5 text-[9px] font-black uppercase transition sm:flex-row sm:gap-1 sm:text-[10px] ${
                            activeGame === 'rps'
                                ? 'bg-[#FBE37A] shadow-[2px_2px_0_#1A1D1A]'
                                : 'bg-[#FFFDF5]/90 opacity-85 hover:bg-[#FFFDF5] hover:opacity-100'
                        }`}
                    >
                        <Hand className="h-3 w-3 shrink-0" strokeWidth={2.5} />
                        <span className="truncate">RPS</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onSelectGame('ttt')}
                        className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-[#1A1D1A] px-1 py-1.5 text-[9px] font-black uppercase transition sm:flex-row sm:gap-1 sm:text-[10px] ${
                            activeGame === 'ttt'
                                ? 'bg-[#9BE7B8] shadow-[2px_2px_0_#1A1D1A]'
                                : 'bg-[#FFFDF5]/90 opacity-85 hover:bg-[#FFFDF5] hover:opacity-100'
                        }`}
                    >
                        <Grid3X3
                            className="h-3 w-3 shrink-0"
                            strokeWidth={2.5}
                        />
                        <span className="truncate">TTT</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onSelectGame('tod')}
                        className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-[#1A1D1A] px-1 py-1.5 text-[9px] font-black uppercase transition sm:flex-row sm:gap-1 sm:text-[10px] ${
                            activeGame === 'tod'
                                ? 'bg-[#FFD6E8] shadow-[2px_2px_0_#1A1D1A]'
                                : 'bg-[#FFFDF5]/90 opacity-85 hover:bg-[#FFFDF5] hover:opacity-100'
                        }`}
                    >
                        <Flame className="h-3 w-3 shrink-0" strokeWidth={2.5} />
                        <span className="truncate">T/D</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onSelectGame('chase')}
                        className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-[#1A1D1A] px-1 py-1.5 text-[9px] font-black uppercase transition sm:flex-row sm:gap-1 sm:text-[10px] ${
                            activeGame === 'chase'
                                ? 'bg-[#A8DCFF] shadow-[2px_2px_0_#1A1D1A]'
                                : 'bg-[#FFFDF5]/90 opacity-85 hover:bg-[#FFFDF5] hover:opacity-100'
                        }`}
                    >
                        <Zap className="h-3 w-3 shrink-0" strokeWidth={2.5} />
                        <span className="truncate">Chase</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onSelectGame('chess')}
                        className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-[#1A1D1A] px-1 py-1.5 text-[9px] font-black uppercase transition sm:flex-row sm:gap-1 sm:text-[10px] ${
                            activeGame === 'chess'
                                ? 'bg-[#FBE37A] shadow-[2px_2px_0_#1A1D1A]'
                                : 'bg-[#FFFDF5]/90 opacity-85 hover:bg-[#FFFDF5] hover:opacity-100'
                        }`}
                    >
                        <Crown className="h-3 w-3 shrink-0" strokeWidth={2.5} />
                        <span className="truncate">Chess</span>
                    </button>
                </div>
            </div>

            {/* Cartoon Paper Game Body */}
            <div
                className={`chikata-paper relative bg-[#FFFDF5] ${
                    isExpanded
                        ? 'flex min-h-0 grow flex-col justify-center overflow-y-auto px-4 py-4 sm:px-6 sm:py-5'
                        : 'px-3 py-3 sm:px-4 sm:py-3.5'
                }`}
            >
                {/* 1. Bato-Bato-Pik */}
                {activeGame === 'rps' && (
                    <div
                        className={`mx-auto flex w-full flex-col ${
                            isExpanded ? 'max-w-xl gap-5' : 'gap-3'
                        }`}
                    >
                        {/* Clean Scoreboard Bar */}
                        <div
                            className={`flex items-center justify-between rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] font-black shadow-[2px_2px_0_#1A1D1A] ${
                                isExpanded
                                    ? 'px-4 py-2.5 text-sm sm:text-base'
                                    : 'px-3 py-1.5 text-xs'
                            }`}
                        >
                            <span>You: {rps.myScore}</span>
                            <span
                                className={`rounded-lg border border-[#1A1D1A] bg-[#FFFDF5] font-black text-[#1A1D1A] uppercase ${
                                    isExpanded
                                        ? 'px-3 py-1 text-xs'
                                        : 'px-2 py-0.5 text-[10px]'
                                }`}
                            >
                                Round {rps.round}
                            </span>
                            <span className="max-w-36 truncate">
                                {partnerLabel}: {rps.partnerScore}
                            </span>
                        </div>

                        {bothRpsPicked && rpsOutcome ? (
                            <div
                                className={`flex flex-col ${
                                    isExpanded ? 'gap-4' : 'gap-2.5'
                                }`}
                            >
                                <div
                                    className={`grid grid-cols-3 items-center ${
                                        isExpanded ? 'gap-4' : 'gap-2'
                                    }`}
                                >
                                    <div
                                        className={`chikata-paper relative flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] shadow-[2px_2px_0_#1A1D1A] ${
                                            isExpanded ? 'py-6 sm:py-8' : 'py-2.5'
                                        }`}
                                    >
                                        <HandIcon
                                            choice={rps.myChoice!}
                                            className={
                                                isExpanded
                                                    ? 'h-12 w-12 sm:h-14 sm:w-14'
                                                    : 'h-7 w-7'
                                            }
                                        />
                                        <span
                                            className={`font-black uppercase ${
                                                isExpanded
                                                    ? 'text-sm sm:text-base'
                                                    : 'text-[11px]'
                                            }`}
                                        >
                                            {rps.myChoice}
                                        </span>
                                        <span
                                            className={`font-bold text-[#1A1D1A]/60 ${
                                                isExpanded
                                                    ? 'text-xs'
                                                    : 'text-[10px]'
                                            }`}
                                        >
                                            You
                                        </span>
                                    </div>

                                    <div className="flex flex-col items-center gap-1 text-center">
                                        <span
                                            className={`rounded-xl border-2 border-[#1A1D1A] font-black uppercase shadow-[2px_2px_0_#1A1D1A] ${rpsOutcome.bg} ${
                                                isExpanded
                                                    ? 'px-4 py-2 text-sm sm:text-base'
                                                    : 'px-2.5 py-1 text-xs'
                                            }`}
                                        >
                                            {rpsOutcome.text}
                                        </span>
                                    </div>

                                    <div
                                        className={`chikata-paper relative flex flex-col items-center gap-1.5 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] shadow-[2px_2px_0_#1A1D1A] ${
                                            isExpanded ? 'py-6 sm:py-8' : 'py-2.5'
                                        }`}
                                    >
                                        <HandIcon
                                            choice={rps.partnerChoice!}
                                            className={
                                                isExpanded
                                                    ? 'h-12 w-12 sm:h-14 sm:w-14'
                                                    : 'h-7 w-7'
                                            }
                                        />
                                        <span
                                            className={`font-black uppercase ${
                                                isExpanded
                                                    ? 'text-sm sm:text-base'
                                                    : 'text-[11px]'
                                            }`}
                                        >
                                            {rps.partnerChoice}
                                        </span>
                                        <span
                                            className={`max-w-24 truncate font-bold text-[#1A1D1A]/60 ${
                                                isExpanded
                                                    ? 'text-xs'
                                                    : 'text-[10px]'
                                            }`}
                                        >
                                            {partnerLabel}
                                        </span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={onNextRpsRound}
                                    className={`chikata-btn inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#9BE7B8] font-black uppercase ${
                                        isExpanded
                                            ? 'py-3.5 text-sm'
                                            : 'py-2 text-xs'
                                    }`}
                                >
                                    <RotateCcw
                                        className="h-4 w-4"
                                        strokeWidth={2.5}
                                    />
                                    Play Again
                                </button>
                            </div>
                        ) : (
                            <>
                                <div
                                    className={`grid grid-cols-3 ${
                                        isExpanded ? 'gap-3.5 sm:gap-4' : 'gap-2'
                                    }`}
                                >
                                    {RPS_CHOICES.map((item) => {
                                        const selected =
                                            rps.myChoice === item.value;
                                        return (
                                            <button
                                                key={item.value}
                                                type="button"
                                                disabled={rps.myChoice !== null}
                                                onClick={() =>
                                                    onPickRps(item.value)
                                                }
                                                className={`chikata-btn chikata-paper relative flex flex-col items-center justify-center rounded-2xl font-black uppercase disabled:cursor-default ${
                                                    isExpanded
                                                        ? 'gap-2.5 py-7 text-sm sm:py-9 sm:text-base'
                                                        : 'gap-1 py-2.5 text-xs'
                                                } ${
                                                    selected
                                                        ? `${item.bg} ring-2 ring-[#0F7A4D] ring-offset-1`
                                                        : rps.myChoice !== null
                                                          ? 'bg-[#FDF6E3] opacity-40'
                                                          : item.bg
                                                }`}
                                            >
                                                <HandIcon
                                                    choice={item.value}
                                                    className={
                                                        isExpanded
                                                            ? 'h-12 w-12 sm:h-16 sm:w-16'
                                                            : 'h-7 w-7'
                                                    }
                                                />
                                                <span>{item.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <p
                                    className={`text-center font-extrabold text-[#1A1D1A]/75 ${
                                        isExpanded ? 'text-sm' : 'text-xs'
                                    }`}
                                >
                                    {rps.myChoice
                                        ? `You picked ${rps.myChoice.toUpperCase()} — waiting for ${partnerLabel}...`
                                        : rps.partnerChoice
                                          ? `${partnerLabel} is ready! Choose your move.`
                                          : 'Choose your move'}
                                </p>
                            </>
                        )}
                    </div>
                )}

                {/* 2. Tic-Tac-Toe */}
                {activeGame === 'ttt' && (
                    <div
                        className={`mx-auto flex w-full items-center ${
                            isExpanded
                                ? 'max-w-xl flex-col justify-center gap-6 sm:flex-row sm:gap-8'
                                : 'justify-between gap-4'
                        }`}
                    >
                        <div
                            className={`chikata-dots grid shrink-0 grid-cols-3 rounded-2xl border-2 border-[#1A1D1A] bg-[#0F7A4D] shadow-[3px_3px_0_#1A1D1A] ${
                                isExpanded
                                    ? 'w-60 gap-2.5 p-3 sm:w-72'
                                    : 'w-40 gap-1.5 p-2'
                            }`}
                        >
                            {ttt.board.map((cell, idx) => {
                                const canClick =
                                    cell === null &&
                                    ttt.winner === null &&
                                    ttt.turn === ttt.myMark;
                                return (
                                    <button
                                        key={idx}
                                        type="button"
                                        disabled={!canClick}
                                        onClick={() => onPlayTtt(idx)}
                                        className={`chikata-paper relative flex aspect-square items-center justify-center rounded-xl border-2 border-[#1A1D1A] font-black shadow-[2px_2px_0_#1A1D1A] transition ${
                                            isExpanded
                                                ? 'text-3xl sm:text-4xl'
                                                : 'h-11 w-11 text-lg'
                                        } ${
                                            cell === 'X'
                                                ? 'bg-[#FFD6E8] text-[#E84C3D]'
                                                : cell === 'O'
                                                  ? 'bg-[#9BE7B8] text-[#0F7A4D]'
                                                  : canClick
                                                    ? 'bg-[#FFFDF5] hover:bg-[#FBE37A]'
                                                    : 'bg-[#FDF6E3] opacity-85'
                                        }`}
                                    >
                                        {cell ?? ''}
                                    </button>
                                );
                            })}
                        </div>

                        <div
                            className={`flex flex-col gap-3 ${
                                isExpanded
                                    ? 'items-center text-center sm:items-start sm:text-left'
                                    : 'grow items-start'
                            }`}
                        >
                            <span
                                className={`rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] font-black shadow-[2px_2px_0_#1A1D1A] ${
                                    isExpanded
                                        ? 'px-4 py-2 text-sm'
                                        : 'px-2.5 py-1 text-[11px]'
                                }`}
                            >
                                You ({ttt.myMark}) {ttt.myScore} –{' '}
                                {ttt.partnerScore} {partnerLabel}
                            </span>

                            {ttt.winner ? (
                                <>
                                    <span
                                        className={`rounded-xl border-2 border-[#1A1D1A] font-black uppercase shadow-[2px_2px_0_#1A1D1A] ${
                                            isExpanded
                                                ? 'px-4 py-2 text-base'
                                                : 'px-2.5 py-1 text-xs'
                                        } ${
                                            ttt.winner === ttt.myMark
                                                ? 'bg-[#9BE7B8]'
                                                : ttt.winner === 'draw'
                                                  ? 'bg-[#FBE37A]'
                                                  : 'bg-[#FFD6E8]'
                                        }`}
                                    >
                                        {ttt.winner === ttt.myMark
                                            ? 'YOU WIN!'
                                            : ttt.winner === 'draw'
                                              ? 'DRAW!'
                                              : 'YOU LOSE!'}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={onResetTtt}
                                        className={`chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FBE37A] font-black uppercase ${
                                            isExpanded
                                                ? 'px-5 py-2.5 text-sm'
                                                : 'px-3 py-1.5 text-xs'
                                        }`}
                                    >
                                        <RotateCcw
                                            className="h-4 w-4"
                                            strokeWidth={2.5}
                                        />
                                        Again
                                    </button>
                                </>
                            ) : (
                                <span
                                    className={`rounded-xl border-2 border-[#1A1D1A] font-black ${
                                        isExpanded
                                            ? 'px-4 py-2 text-sm'
                                            : 'px-2.5 py-1 text-xs'
                                    } ${
                                        ttt.turn === ttt.myMark
                                            ? 'bg-[#9BE7B8] shadow-[2px_2px_0_#1A1D1A]'
                                            : 'bg-[#FDF6E3]'
                                    }`}
                                >
                                    {ttt.turn === ttt.myMark
                                        ? `Your turn (${ttt.myMark})`
                                        : `${partnerLabel}'s turn...`}
                                </span>
                            )}
                        </div>
                    </div>
                )}

                {/* 3. Pinoy Truth or Dare */}
                {activeGame === 'tod' && (
                    <div
                        className={`mx-auto flex w-full flex-col ${
                            isExpanded ? 'max-w-xl gap-5' : 'gap-3'
                        }`}
                    >
                        {tod.prompt ? (
                            <div
                                className={`chikata-paper relative overflow-hidden rounded-2xl border-2 border-[#1A1D1A] shadow-[3px_3px_0_#1A1D1A] ${
                                    isExpanded ? 'p-6 sm:p-8' : 'p-3.5'
                                } ${
                                    tod.mode === 'truth'
                                        ? 'bg-[#A8DCFF]'
                                        : 'bg-[#FFD6E8]'
                                }`}
                            >
                                <div
                                    className={`mb-2.5 flex items-center justify-between font-black uppercase ${
                                        isExpanded ? 'text-xs' : 'text-[10px]'
                                    }`}
                                >
                                    <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#FFFDF5] px-2.5 py-0.5">
                                        {tod.mode}
                                    </span>
                                    <span className="rounded-lg border border-[#1A1D1A] bg-[#FFFDF5]/80 px-2.5 py-0.5">
                                        {tod.pickedBy === 'self'
                                            ? 'You picked'
                                            : `${partnerLabel} picked`}
                                    </span>
                                </div>
                                <p
                                    className={`leading-snug font-black text-[#1A1D1A] ${
                                        isExpanded
                                            ? 'text-lg sm:text-2xl'
                                            : 'text-sm font-extrabold'
                                    }`}
                                >
                                    {tod.prompt}
                                </p>
                            </div>
                        ) : (
                            <div
                                className={`chikata-paper relative rounded-2xl border-2 border-dashed border-[#1A1D1A]/40 bg-[#FDF6E3] text-center font-extrabold text-[#1A1D1A]/75 ${
                                    isExpanded
                                        ? 'px-6 py-10 text-base'
                                        : 'px-3 py-3 text-xs'
                                }`}
                            >
                                Pick Truth or Dare—lalabas sa screen ninyo duha!
                            </div>
                        )}

                        <div
                            className={`grid grid-cols-2 ${
                                isExpanded ? 'gap-4' : 'gap-2.5'
                            }`}
                        >
                            <button
                                type="button"
                                disabled={todCooldown > 0}
                                onClick={() => handleDrawTod('truth')}
                                className={`chikata-btn chikata-paper relative inline-flex items-center justify-center gap-2 rounded-2xl bg-[#A8DCFF] font-black text-[#1A1D1A] uppercase disabled:cursor-not-allowed disabled:opacity-55 ${
                                    isExpanded
                                        ? 'py-4 text-sm sm:text-base'
                                        : 'py-2.5 text-xs'
                                }`}
                            >
                                <Sparkles
                                    className={
                                        isExpanded ? 'h-5 w-5' : 'h-3.5 w-3.5'
                                    }
                                    strokeWidth={2.5}
                                />
                                <span>
                                    {todCooldown > 0
                                        ? `Truth (${todCooldown}s)`
                                        : 'Truth'}
                                </span>
                            </button>
                            <button
                                type="button"
                                disabled={todCooldown > 0}
                                onClick={() => handleDrawTod('dare')}
                                className={`chikata-btn chikata-paper relative inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FFD6E8] font-black text-[#1A1D1A] uppercase disabled:cursor-not-allowed disabled:opacity-55 ${
                                    isExpanded
                                        ? 'py-4 text-sm sm:text-base'
                                        : 'py-2.5 text-xs'
                                }`}
                            >
                                <Flame
                                    className={
                                        isExpanded ? 'h-5 w-5' : 'h-3.5 w-3.5'
                                    }
                                    strokeWidth={2.5}
                                />
                                <span>
                                    {todCooldown > 0
                                        ? `Dare (${todCooldown}s)`
                                        : 'Dare'}
                                </span>
                            </button>
                        </div>
                    </div>
                )}

                {/* 4. Real-Time Chase (Habolan!) */}
                {activeGame === 'chase' && (
                    <div
                        className={`mx-auto flex w-full flex-col ${
                            isExpanded ? 'max-w-2xl gap-4' : 'gap-2.5'
                        }`}
                    >
                        {/* Role, Timer & Score Bar */}
                        <div
                            className={`flex items-center justify-between gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] font-black shadow-[2px_2px_0_#1A1D1A] ${
                                isExpanded
                                    ? 'px-4 py-2 text-sm'
                                    : 'px-2.5 py-1.5 text-[11px]'
                            }`}
                        >
                            <span
                                className={`rounded-lg border-2 border-[#1A1D1A] uppercase ${
                                    isExpanded
                                        ? 'px-2.5 py-0.5 text-xs'
                                        : 'px-2 py-0.5 text-[10px]'
                                } ${
                                    chase.amChaser
                                        ? 'bg-[#E84C3D] text-[#FFFDF5]'
                                        : 'bg-[#9BE7B8] text-[#1A1D1A]'
                                }`}
                            >
                                {chase.amChaser ? 'Catch!' : 'Run!'}
                            </span>
                            <span className="truncate">
                                You {chase.myScore} – {chase.partnerScore}{' '}
                                {partnerLabel}
                            </span>
                            <span
                                className={`rounded-lg border-2 border-[#1A1D1A] bg-[#FBE37A] ${
                                    isExpanded
                                        ? 'px-2.5 py-0.5 text-xs'
                                        : 'px-2 py-0.5 text-[10px]'
                                }`}
                            >
                                {chaseTimeLeft}s
                            </span>
                        </div>

                        <div
                            className={`flex items-center justify-between ${
                                isExpanded
                                    ? 'flex-col gap-4 sm:flex-row sm:gap-5'
                                    : 'gap-3'
                            }`}
                        >
                            {/* 7x5 Cartoon Orchard Arena Grid */}
                            <div
                                className={`chikata-dots grid w-full grow grid-cols-7 rounded-2xl border-2 border-[#1A1D1A] bg-[#0F7A4D] shadow-[3px_3px_0_#1A1D1A] ${
                                    isExpanded
                                        ? 'max-w-[460px] gap-1.5 p-2.5'
                                        : 'gap-1 p-2'
                                }`}
                            >
                                {Array.from({ length: 35 }).map((_, idx) => {
                                    const isMe = idx === chase.myPos;
                                    const isPartner = idx === chase.partnerPos;
                                    const isCaughtTile = isMe && isPartner;

                                    const myR = Math.floor(chase.myPos / 7);
                                    const myC = chase.myPos % 7;
                                    const r = Math.floor(idx / 7);
                                    const c = idx % 7;
                                    const isAdjacent =
                                        Math.abs(myR - r) +
                                            Math.abs(myC - c) ===
                                        1;

                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            disabled={
                                                !isAdjacent ||
                                                chase.winner !== null
                                            }
                                            onClick={() => onMoveChase(idx)}
                                            className={`flex aspect-square items-center justify-center rounded-lg border-2 font-black transition ${
                                                isExpanded
                                                    ? 'text-sm sm:text-base'
                                                    : 'text-[10px]'
                                            } ${
                                                isCaughtTile
                                                    ? 'border-[#1A1D1A] bg-[#FBE37A] text-[#1A1D1A] shadow-[1px_1px_0_#1A1D1A]'
                                                    : isMe
                                                      ? chase.amChaser
                                                          ? 'border-[#1A1D1A] bg-[#E84C3D] text-[#FFFDF5] shadow-[1px_1px_0_#1A1D1A]'
                                                          : 'border-[#1A1D1A] bg-[#9BE7B8] text-[#1A1D1A] shadow-[1px_1px_0_#1A1D1A]'
                                                      : isPartner
                                                        ? chase.amChaser
                                                            ? 'border-[#1A1D1A] bg-[#9BE7B8] text-[#1A1D1A] shadow-[1px_1px_0_#1A1D1A]'
                                                            : 'border-[#1A1D1A] bg-[#E84C3D] text-[#FFFDF5] shadow-[1px_1px_0_#1A1D1A]'
                                                        : isAdjacent &&
                                                            chase.winner ===
                                                                null
                                                          ? 'border-[#1A1D1A]/40 bg-[#FFFDF5] hover:bg-[#FBE37A]'
                                                          : 'border-[#1A1D1A]/20 bg-[#FDF6E3]/90'
                                            }`}
                                        >
                                            {isCaughtTile
                                                ? '!'
                                                : isMe
                                                  ? 'U'
                                                  : isPartner
                                                    ? 'P'
                                                    : ''}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* D-Pad or Result */}
                            {chase.winner ? (
                                <div
                                    className={`flex shrink-0 flex-col items-center gap-2.5 text-center ${
                                        isExpanded ? 'w-36' : 'w-28'
                                    }`}
                                >
                                    <span
                                        className={`rounded-xl border-2 border-[#1A1D1A] font-black uppercase shadow-[2px_2px_0_#1A1D1A] ${
                                            isExpanded
                                                ? 'px-4 py-1.5 text-sm'
                                                : 'px-2.5 py-1 text-xs'
                                        } ${
                                            chase.winner === 'self'
                                                ? 'bg-[#9BE7B8]'
                                                : 'bg-[#FFD6E8]'
                                        }`}
                                    >
                                        {chase.winner === 'self'
                                            ? 'YOU WIN!'
                                            : 'YOU LOSE!'}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={onResetChase}
                                        className={`chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FBE37A] font-black uppercase ${
                                            isExpanded
                                                ? 'px-4 py-2 text-sm'
                                                : 'px-3 py-1.5 text-xs'
                                        }`}
                                    >
                                        <RotateCcw
                                            className="h-4 w-4"
                                            strokeWidth={2.5}
                                        />
                                        Swap
                                    </button>
                                </div>
                            ) : (
                                <div
                                    className={`grid shrink-0 grid-cols-3 gap-1.5 ${
                                        isExpanded ? 'w-36 sm:w-40' : 'w-28'
                                    }`}
                                >
                                    <div />
                                    <button
                                        type="button"
                                        aria-label="Move up"
                                        onClick={() => stepChase(-1, 0)}
                                        className={`chikata-btn flex items-center justify-center rounded-xl bg-[#FDF6E3] ${
                                            isExpanded ? 'h-11 sm:h-12' : 'h-8'
                                        }`}
                                    >
                                        <ChevronUp
                                            className={
                                                isExpanded ? 'h-5 w-5' : 'h-4 w-4'
                                            }
                                            strokeWidth={2.5}
                                        />
                                    </button>
                                    <div />
                                    <button
                                        type="button"
                                        aria-label="Move left"
                                        onClick={() => stepChase(0, -1)}
                                        className={`chikata-btn flex items-center justify-center rounded-xl bg-[#FDF6E3] ${
                                            isExpanded ? 'h-11 sm:h-12' : 'h-8'
                                        }`}
                                    >
                                        <ChevronLeft
                                            className={
                                                isExpanded ? 'h-5 w-5' : 'h-4 w-4'
                                            }
                                            strokeWidth={2.5}
                                        />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Move down"
                                        onClick={() => stepChase(1, 0)}
                                        className={`chikata-btn flex items-center justify-center rounded-xl bg-[#FDF6E3] ${
                                            isExpanded ? 'h-11 sm:h-12' : 'h-8'
                                        }`}
                                    >
                                        <ChevronDown
                                            className={
                                                isExpanded ? 'h-5 w-5' : 'h-4 w-4'
                                            }
                                            strokeWidth={2.5}
                                        />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Move right"
                                        onClick={() => stepChase(0, 1)}
                                        className={`chikata-btn flex items-center justify-center rounded-xl bg-[#FDF6E3] ${
                                            isExpanded ? 'h-11 sm:h-12' : 'h-8'
                                        }`}
                                    >
                                        <ChevronRight
                                            className={
                                                isExpanded ? 'h-5 w-5' : 'h-4 w-4'
                                            }
                                            strokeWidth={2.5}
                                        />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 5. Real-Time 2-Player Chess */}
                {activeGame === 'chess' && (
                    <div
                        className={`mx-auto flex w-full flex-col ${
                            isExpanded ? 'max-w-xl gap-3' : 'gap-2.5'
                        }`}
                    >
                        {/* Chess Status & Score Bar */}
                        <div
                            className={`flex items-center justify-between gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] font-black shadow-[2px_2px_0_#1A1D1A] ${
                                isExpanded
                                    ? 'px-4 py-2 text-xs sm:text-sm'
                                    : 'px-2.5 py-1.5 text-[11px]'
                            }`}
                        >
                            <span className="truncate">
                                You ({chess.myColor === 'w' ? 'White' : 'Black'}
                                ) {chess.myScore} – {chess.partnerScore}{' '}
                                {partnerLabel}
                            </span>
                            {chess.winner ? (
                                <div className="flex shrink-0 items-center gap-1.5">
                                    <span
                                        className={`rounded-lg border-2 border-[#1A1D1A] px-2 py-0.5 text-[10px] uppercase ${
                                            chess.winner === chess.myColor
                                                ? 'bg-[#9BE7B8]'
                                                : chess.winner === 'draw'
                                                  ? 'bg-[#FBE37A]'
                                                  : 'bg-[#FFD6E8]'
                                        }`}
                                    >
                                        {chess.winner === chess.myColor
                                            ? 'You Win!'
                                            : chess.winner === 'draw'
                                              ? 'Draw!'
                                              : 'Checkmate'}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedChessSq(null);
                                            onResetChess();
                                        }}
                                        className="chikata-btn rounded-lg bg-[#FBE37A] px-2 py-0.5 text-[10px] uppercase"
                                    >
                                        Again
                                    </button>
                                </div>
                            ) : (
                                <span
                                    className={`shrink-0 rounded-lg border-2 border-[#1A1D1A] px-2 py-0.5 text-[10px] uppercase ${
                                        chess.inCheck
                                            ? 'bg-[#E84C3D] text-[#FFFDF5]'
                                            : chess.turn === chess.myColor
                                              ? 'bg-[#9BE7B8]'
                                              : 'bg-[#FFFDF5]'
                                    }`}
                                >
                                    {chess.inCheck
                                        ? 'Check!'
                                        : chess.turn === chess.myColor
                                          ? 'Your Turn'
                                          : `${partnerLabel}'s Turn`}
                                </span>
                            )}
                        </div>

                        {/* 8x8 Cartoon-Paper Chessboard (flipped cleanly for Black) */}
                        <div
                            className={`chikata-dots mx-auto w-full rounded-2xl border-2 border-[#1A1D1A] bg-[#0F7A4D] p-2 shadow-[4px_4px_0_#1A1D1A] ${
                                isExpanded
                                    ? 'max-w-[min(480px,54dvh)]'
                                    : 'max-w-[284px]'
                            }`}
                        >
                            <div className="grid aspect-square w-full grid-cols-8 overflow-hidden rounded-xl border-2 border-[#1A1D1A]">
                                {Array.from({ length: 64 }).map(
                                    (_, displayIdx) => {
                                        const sqIdx =
                                            chess.myColor === 'w'
                                                ? displayIdx
                                                : 63 - displayIdx;
                                        const row = Math.floor(sqIdx / 8);
                                        const col = sqIdx % 8;
                                        const isDarkSquare =
                                            (row + col) % 2 === 1;
                                        const piece = chess.board[sqIdx];
                                        const isSelected =
                                            selectedChessSq === sqIdx;
                                        const isLegalTarget =
                                            chessLegalTargets.includes(sqIdx);
                                        const isLastMove =
                                            chess.lastMove?.[0] === sqIdx ||
                                            chess.lastMove?.[1] === sqIdx;

                                        return (
                                            <button
                                                key={sqIdx}
                                                type="button"
                                                onClick={() =>
                                                    handleChessSquareClick(
                                                        sqIdx,
                                                    )
                                                }
                                                className={`relative flex aspect-square items-center justify-center leading-none select-none ${
                                                    isExpanded
                                                        ? 'text-2xl sm:text-4xl'
                                                        : 'text-xl sm:text-2xl'
                                                } ${
                                                    isSelected
                                                        ? 'bg-[#FBE37A]'
                                                        : isLastMove
                                                          ? isDarkSquare
                                                              ? 'bg-[#9BE7B8]'
                                                              : 'bg-[#FFF3B0]'
                                                          : isDarkSquare
                                                            ? 'bg-[#6CC496]'
                                                            : 'bg-[#FDF6E3]'
                                                }`}
                                            >
                                                {piece && (
                                                    <span
                                                        className={
                                                            piece.color === 'w'
                                                                ? 'text-[#FFFDF5] [text-shadow:0_1px_0_#1A1D1A,1px_0_0_#1A1D1A,-1px_0_0_#1A1D1A,0_-1px_0_#1A1D1A]'
                                                                : 'text-[#1A1D1A]'
                                                        }
                                                    >
                                                        {
                                                            PIECE_GLYPHS[
                                                                piece.color
                                                            ][piece.type]
                                                        }
                                                    </span>
                                                )}

                                                {isLegalTarget && (
                                                    <span
                                                        className={`pointer-events-none absolute rounded-full ${
                                                            piece
                                                                ? 'inset-0.5 border-[3px] border-[#E84C3D]'
                                                                : 'h-2.5 w-2.5 border border-[#1A1D1A] bg-[#FBE37A]'
                                                        }`}
                                                    />
                                                )}
                                            </button>
                                        );
                                    },
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
