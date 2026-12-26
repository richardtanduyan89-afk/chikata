import {
    ArrowLeft,
    Brain,
    Check,
    CircleDot,
    Crown,
    Dices,
    Flag,
    Flame,
    Grid3X3,
    Hand,
    HelpCircle,
    Languages,
    Loader2,
    RotateCcw,
    Scale,
    Sparkles,
    X,
} from 'lucide-react';
import { memo, useEffect, useRef, useState } from 'react';
import {
    ChikataActionPill,
    ChikataPill,
} from '@/components/chikata/ChikataPill';
import type {
    ChessState,
    Connect4State,
    FlagState,
    GameType,
    HenyoState,
    MemoryState,
    RpsChoice,
    RpsState,
    TodState,
    TttState,
    WyrState,
} from '@/hooks/use-chikata-webrtc';
import { useChikataTranslate } from '@/hooks/use-chikata-translate';
import { getLegalChessMoves, PIECE_GLYPHS } from '@/lib/chikata-chess';
import {
    CONNECT4_COLS,
    FLAG_SCENARIOS,
    MEMORY_SYMBOLS,
    WYR_QUESTIONS,
} from '@/lib/chikata-minigames';
import { getChikataDares, getChikataTruths } from '@/lib/chikata-tod';
import { createShuffledDeck } from '@/lib/chikata-topics';

interface GameHubProps {
    activeGame: GameType;
    partnerInvitedGame?: GameType | null;
    topGame?: GameType | null;
    isExpanded: boolean;
    rps: RpsState;
    ttt: TttState;
    tod: TodState;
    chess: ChessState;
    henyo: HenyoState;
    c4: Connect4State;
    wyr: WyrState;
    flag: FlagState;
    mem: MemoryState;
    partnerNickname: string | null;
    onSelectGame: (game: GameType) => void;
    onToggleExpand: () => void;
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
    onClose: () => void;
}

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

const GAME_CATALOG: {
    id: GameType;
    name: string;
    tagline: string;
    bg: string;
    icon: typeof Hand;
}[] = [
    {
        id: 'flag',
        name: 'Red or Green Flag',
        tagline: 'Marites Verdict',
        bg: 'bg-[#FFD6E8]',
        icon: Flag,
    },
    {
        id: 'rps',
        name: 'Bato-Pik',
        tagline: 'Rock Paper Scissors',
        bg: 'bg-[#FBE37A]',
        icon: Hand,
    },
    {
        id: 'tod',
        name: 'Truth or Dare',
        tagline: '1,000+ Pinoy Prompts',
        bg: 'bg-[#FFD6E8]',
        icon: Flame,
    },
    {
        id: 'henyo',
        name: 'Pinoy Henyo',
        tagline: 'Guess the Word',
        bg: 'bg-[#A8DCFF]',
        icon: HelpCircle,
    },
    {
        id: 'wyr',
        name: 'Would You Rather',
        tagline: 'Pick A or B',
        bg: 'bg-[#FBE37A]',
        icon: Scale,
    },
    {
        id: 'ttt',
        name: 'Tic-Tac-Toe',
        tagline: '3 in a Row',
        bg: 'bg-[#9BE7B8]',
        icon: Grid3X3,
    },
    {
        id: 'c4',
        name: 'Connect 4',
        tagline: 'Drop 4 in a Row',
        bg: 'bg-[#9BE7B8]',
        icon: CircleDot,
    },
    {
        id: 'chess',
        name: 'Chess',
        tagline: '2-Player Board',
        bg: 'bg-[#FBE37A]',
        icon: Crown,
    },
    {
        id: 'mem',
        name: 'Memory Flip',
        tagline: 'Match Card Pairs',
        bg: 'bg-[#A8DCFF]',
        icon: Brain,
    },
];

const GAME_INSTRUCTIONS: Record<GameType, string> = {
    flag: 'Chikata Original! Both vote Red Flag or Green Flag — compare standards & debate!',
    rps: 'Pick Rock, Paper, or Scissors — sabay mo-reveal inyong pick!',
    ttt: 'Take turns placing X or O — first to 3 in a row wins!',
    tod: 'Tap Truth or Dare — prompt appears on both screens!',
    chess: 'Tap a piece to see legal moves — checkmate the King to win!',
    henyo: 'Clue giver answers Oo / Dili / Pwede only — tap Correct (+1) if guessed!',
    c4: 'Tap any column to drop your chip — connect 4 in a row to win!',
    wyr: 'Both players must pick first to reveal & unlock Next!',
    mem: 'Flip 2 cards on your turn — match pairs to score & go again!',
};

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

const GameHub = memo(function GameHub({
    activeGame,
    partnerInvitedGame = null,
    topGame = null,
    isExpanded,
    rps,
    ttt,
    tod,
    chess,
    henyo,
    c4,
    wyr,
    flag,
    mem,
    partnerNickname,
    onSelectGame,
    onToggleExpand,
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
    onClose,
}: GameHubProps) {
    const truthDeckRef = useRef<string[]>([]);
    const dareDeckRef = useRef<string[]>([]);
    const todThinkTimerRef = useRef<number | null>(null);
    const prevActiveGameRef = useRef<GameType>(activeGame);
    const helpMenuRef = useRef<HTMLDivElement | null>(null);
    const [showMenu, setShowMenu] = useState(() => partnerInvitedGame === null);
    const [showHelp, setShowHelp] = useState(false);
    const [todCooldown, setTodCooldown] = useState(0);
    const [todThinking, setTodThinking] = useState<'truth' | 'dare' | null>(
        null,
    );
    const [selectedChessSq, setSelectedChessSq] = useState<number | null>(null);
    const {
        loadingKey,
        translations,
        activeLang,
        flipped,
        translateTo,
        resetFlip,
    } = useChikataTranslate();
    const partnerLabel = partnerNickname ?? 'Stranger';
    const partnerNameSizeClass =
        partnerLabel.length > 14
            ? 'text-[8.5px] sm:text-[11px]'
            : partnerLabel.length > 8
              ? 'text-[9.5px] sm:text-xs'
              : 'text-[10.5px] sm:text-sm';
    const turnTextSizeClass =
        partnerLabel.length > 14
            ? 'text-[8.5px] sm:text-xs'
            : partnerLabel.length > 8
              ? 'text-[9.5px] sm:text-sm'
              : 'text-[10.5px] sm:text-base';

    useEffect(() => {
        resetFlip('tod');
    }, [resetFlip, tod.prompt]);

    useEffect(() => {
        resetFlip('henyo');
    }, [henyo.word, resetFlip]);

    useEffect(() => {
        resetFlip('wyr-a');
        resetFlip('wyr-b');
    }, [resetFlip, wyr.questionIndex]);

    useEffect(() => {
        resetFlip('flag');
    }, [resetFlip, flag.scenarioIndex]);

    // Clear stale selected chess square on any move, game end, or reset
    useEffect(() => {
        setSelectedChessSq(null);
    }, [chess.lastMove, chess.winner, chess.myColor]);

    // Close How-to-Play popover when switching games, returning to menu, or clicking outside
    useEffect(() => {
        setShowHelp(false);
    }, [activeGame, showMenu]);

    useEffect(() => {
        if (!showHelp) {
            return;
        }
        const handleOutside = (event: MouseEvent) => {
            if (
                helpMenuRef.current &&
                !helpMenuRef.current.contains(event.target as Node)
            ) {
                setShowHelp(false);
            }
        };
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setShowHelp(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleKey);
        };
    }, [showHelp]);

    // If partner switches to a game, jump directly into that game
    useEffect(() => {
        if (prevActiveGameRef.current !== activeGame) {
            prevActiveGameRef.current = activeGame;
            setShowMenu(false);
        }
    }, [activeGame]);

    const currentGameMeta =
        GAME_CATALOG.find((g) => g.id === activeGame) ?? GAME_CATALOG[0];
    const CurrentGameIcon = currentGameMeta.icon;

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

    useEffect(() => {
        return () => {
            if (todThinkTimerRef.current !== null) {
                window.clearTimeout(todThinkTimerRef.current);
            }
        };
    }, []);

    const handleDrawTod = (mode: 'truth' | 'dare') => {
        if (todCooldown > 0 || todThinking !== null) {
            return;
        }

        const deckRef = mode === 'truth' ? truthDeckRef : dareDeckRef;
        if (deckRef.current.length === 0) {
            deckRef.current = createShuffledDeck(
                mode === 'truth' ? getChikataTruths() : getChikataDares(),
            );
        }

        const chosen = deckRef.current.pop();
        if (!chosen) {
            return;
        }

        setTodThinking(mode);
        todThinkTimerRef.current = window.setTimeout(() => {
            todThinkTimerRef.current = null;
            setTodThinking(null);
            onDrawTod(mode, chosen);
        }, 650);
    };

    const bothRpsPicked = rps.myChoice !== null && rps.partnerChoice !== null;
    const rpsOutcome = bothRpsPicked
        ? getRpsOutcome(rps.myChoice!, rps.partnerChoice!)
        : null;

    return (
        <div className="chikata-panel chikata-panel-in relative mx-auto flex h-full w-full flex-col overflow-hidden rounded-3xl bg-[#FFFDF5] text-[#1A1D1A] transition-all duration-200">
            {/* Orchard-Green Cartoon Paper Header Strip */}
            <div className="chikata-dots flex items-center justify-between gap-2 border-b-2 border-[#1A1D1A] bg-[var(--chikata-primary)] px-3 py-2.5 sm:px-4 sm:py-3">
                <div className="flex min-w-0 items-center gap-2">
                    {showMenu ? (
                        <ChikataPill
                            tone="cream"
                            size="md"
                            icon={
                                <Dices
                                    className="h-[18px] w-[18px] text-[var(--chikata-primary)]"
                                    strokeWidth={2.5}
                                />
                            }
                        >
                            Choose a Game
                        </ChikataPill>
                    ) : (
                        <>
                            <ChikataActionPill
                                tone="cream"
                                size="sm"
                                onClick={() => setShowMenu(true)}
                                icon={
                                    <ArrowLeft
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2.75}
                                    />
                                }
                            >
                                Games
                            </ChikataActionPill>
                            <ChikataPill
                                tone="yellow"
                                customBgClass={`${currentGameMeta.bg} text-[#1A1D1A]`}
                                size="sm"
                                icon={
                                    <CurrentGameIcon
                                        className="h-3.5 w-3.5 shrink-0"
                                        strokeWidth={2.75}
                                    />
                                }
                            >
                                {currentGameMeta.name}
                            </ChikataPill>
                        </>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    {!showMenu && (
                        <div ref={helpMenuRef} className="relative">
                            <button
                                type="button"
                                onClick={() => setShowHelp((prev) => !prev)}
                                aria-label={`How to play ${currentGameMeta.name}`}
                                aria-expanded={showHelp}
                                aria-haspopup="dialog"
                                title="How to Play"
                                className={`chikata-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#1A1D1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBE37A] ${
                                    showHelp ? 'bg-[#9BE7B8]' : 'bg-[#FBE37A]'
                                }`}
                            >
                                <HelpCircle
                                    className="h-4 w-4"
                                    strokeWidth={2.5}
                                />
                            </button>

                            {showHelp && (
                                <div
                                    role="dialog"
                                    aria-label={`How to play ${currentGameMeta.name}`}
                                    className="chikata-panel-in absolute top-10 right-0 z-40 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border-2 border-[#1A1D1A] bg-[#FFFDF5] p-3.5 text-[#1A1D1A] shadow-[5px_5px_0_#1A1D1A] sm:w-72"
                                >
                                    <div className="mb-1.5 flex items-center justify-between gap-2 border-b-2 border-[#1A1D1A]/15 pb-1.5">
                                        <span className="inline-flex items-center gap-1.5 text-xs font-black tracking-wide uppercase">
                                            <HelpCircle
                                                className="h-3.5 w-3.5 text-[var(--chikata-primary)]"
                                                strokeWidth={2.75}
                                            />
                                            <span>How to Play</span>
                                        </span>
                                        <span className="rounded-md border border-[#1A1D1A] bg-[#FBE37A] px-1.5 py-0.5 text-[10px] font-black uppercase">
                                            {currentGameMeta.name}
                                        </span>
                                    </div>
                                    <p className="text-xs leading-relaxed font-bold text-[#1A1D1A]/85 sm:text-[13px]">
                                        {GAME_INSTRUCTIONS[activeGame]}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close games"
                        className="chikata-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFD6E8] text-[#1A1D1A]"
                    >
                        <X className="h-4 w-4" strokeWidth={2.5} />
                    </button>
                </div>
            </div>

            {/* Cartoon Paper Game Body */}
            <div
                className={`chikata-scroll relative flex min-h-0 grow flex-col bg-[#FFFDF5] ${
                    !showMenu &&
                    activeGame !== 'mem' &&
                    activeGame !== 'chess' &&
                    activeGame !== 'ttt' &&
                    activeGame !== 'c4'
                        ? 'chikata-paper'
                        : ''
                } ${
                    showMenu ||
                    activeGame === 'mem' ||
                    activeGame === 'chess' ||
                    activeGame === 'ttt' ||
                    activeGame === 'c4'
                        ? 'overflow-y-auto p-2.5 sm:overflow-hidden sm:p-4'
                        : 'overflow-y-auto px-3 py-2.5 sm:px-6 sm:py-5'
                }`}
            >
                <div
                    className={
                        showMenu ||
                        activeGame === 'mem' ||
                        activeGame === 'chess' ||
                        activeGame === 'ttt' ||
                        activeGame === 'c4'
                            ? 'flex h-full min-h-0 w-full flex-col'
                            : 'my-auto w-full'
                    }
                >
                {/* 0. Full-Stage Visual Game Menu Lobby (Featured Chikata Original + Fluid 4x2 Grid) */}
                {showMenu && (
                    <div className="flex h-full min-h-0 w-full flex-col gap-2.5 sm:gap-3.5">
                        {/* Featured Chikata Original Signature Banner */}
                        <button
                            type="button"
                            onClick={() => {
                                onSelectGame('flag');
                                setShowMenu(false);
                            }}
                            className={`chikata-btn relative flex w-full shrink-0 items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-left sm:px-5 sm:py-4 ${
                                topGame === 'flag'
                                    ? 'bg-[#E84C3D] text-[#FFFDF5]'
                                    : 'bg-gradient-to-r from-[#FFD6E8] via-[#FFFDF5] to-[#9BE7B8] text-[#1A1D1A]'
                            } ${
                                activeGame === 'flag'
                                    ? 'ring-2 ring-[var(--chikata-primary)] ring-offset-1'
                                    : ''
                            }`}
                        >
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#1A1D1A] bg-[#E84C3D] text-[#FFFDF5] shadow-[2px_2px_0_#1A1D1A] sm:h-12 sm:w-12">
                                    <Flag
                                        className="h-5 w-5 sm:h-6 sm:w-6"
                                        strokeWidth={2.5}
                                    />
                                </span>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="truncate text-sm font-black sm:text-base md:text-lg">
                                            Red Flag or Green Flag?
                                        </span>
                                        <span className="rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FBE37A] px-2 py-0.5 text-[9px] font-black tracking-wide text-[#1A1D1A] uppercase shadow-[1px_1px_0_#1A1D1A] sm:text-[10px]">
                                            {partnerInvitedGame === 'flag'
                                                ? 'PARTNER PICKED!'
                                                : topGame === 'flag'
                                                  ? 'TOP #1 · ORIGINAL'
                                                  : 'CHIKATA ORIGINAL'}
                                        </span>
                                    </div>
                                    <p
                                        className={`truncate text-[11px] font-bold sm:text-xs md:text-sm ${
                                            topGame === 'flag'
                                                ? 'text-[#FFFDF5]/90'
                                                : 'text-[#1A1D1A]/75'
                                        }`}
                                    >
                                        Marites Verdict — compare standards &amp;
                                        debate!
                                    </p>
                                </div>
                            </div>
                            <span className="shrink-0 rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-3 py-1.5 text-xs font-black text-[#1A1D1A] uppercase shadow-[2px_2px_0_#1A1D1A] sm:px-4 sm:py-2">
                                Play
                            </span>
                        </button>

                        <div className="grid min-h-0 w-full grow grid-cols-2 gap-2.5 sm:grid-cols-4 sm:grid-rows-2 sm:gap-3.5">
                            {GAME_CATALOG.filter((item) => item.id !== 'flag')
                                .sort((a, b) =>
                                    a.id === topGame
                                        ? -1
                                        : b.id === topGame
                                          ? 1
                                          : 0,
                                )
                                .map((item) => {
                                    const Icon = item.icon;
                                    const isCurrent = activeGame === item.id;
                                    const isTop = item.id === topGame;
                                    const isPartnerPick =
                                        item.id === partnerInvitedGame;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => {
                                                onSelectGame(item.id);
                                                setShowMenu(false);
                                            }}
                                            className={`chikata-btn relative flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-2xl p-3 text-center sm:gap-2 sm:p-4 md:p-5 ${
                                                isPartnerPick || isTop
                                                    ? 'bg-[#E84C3D] text-[#FFFDF5]'
                                                    : `${item.bg} text-[#1A1D1A]`
                                            } ${
                                                isCurrent
                                                    ? 'ring-2 ring-[var(--chikata-primary)] ring-offset-1'
                                                    : ''
                                            }`}
                                        >
                                            {(isPartnerPick || isTop) && (
                                                <span className="absolute -top-2 right-2 rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FBE37A] px-2 py-0.5 text-[9px] font-black tracking-wide text-[#1A1D1A] uppercase shadow-[1px_1px_0_#1A1D1A] sm:text-[10px]">
                                                    {isPartnerPick
                                                        ? 'PICKED!'
                                                        : 'TOP #1'}
                                                </span>
                                            )}
                                            <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] text-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A] sm:h-12 sm:w-12 md:h-14 md:w-14">
                                                <Icon
                                                    className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7"
                                                    strokeWidth={2.5}
                                                />
                                            </span>
                                            <span className="text-xs leading-tight font-black sm:text-sm md:text-base">
                                                {item.name}
                                            </span>
                                            <span
                                                className={`hidden text-[11px] leading-tight font-bold sm:block md:text-xs ${
                                                    isPartnerPick || isTop
                                                        ? 'text-[#FFFDF5]/90'
                                                        : 'text-[#1A1D1A]/75'
                                                }`}
                                            >
                                                {item.tagline}
                                            </span>
                                        </button>
                                    );
                                })}
                        </div>
                    </div>
                )}

                {/* 0.5 Chikata Original: Red Flag or Green Flag? (Marites Verdict) */}
                {!showMenu && activeGame === 'flag' && (() => {
                    const scenario =
                        FLAG_SCENARIOS[
                            flag.scenarioIndex % FLAG_SCENARIOS.length
                        ];
                    const bothPicked =
                        flag.myChoice !== null && flag.partnerChoice !== null;
                    const sameStandards =
                        bothPicked && flag.myChoice === flag.partnerChoice;
                    const matchPct =
                        flag.rounds > 0
                            ? Math.round((flag.matches / flag.rounds) * 100)
                            : null;
                    return (
                        <div
                            className={`mx-auto flex w-full flex-col ${
                                isExpanded
                                    ? 'max-w-xl gap-3 sm:gap-4 md:max-w-3xl md:gap-5 lg:max-w-4xl'
                                    : 'gap-2.5'
                            }`}
                        >
                            {/* Top Meta Bar */}
                            <div
                                className={`flex items-center justify-between gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] font-black shadow-[2px_2px_0_#1A1D1A] ${
                                    isExpanded
                                        ? 'px-4 py-2 text-xs sm:text-sm md:px-5 md:py-2.5 md:text-base'
                                        : 'px-3 py-1.5 text-[11px]'
                                }`}
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="rounded-md border border-[#1A1D1A] bg-[#FBE37A] px-1.5 py-0.5 text-[9px] uppercase sm:text-[10px]">
                                        Original
                                    </span>
                                    <span>
                                        Scenario #
                                        {flag.rounds + (bothPicked ? 0 : 1)}
                                    </span>
                                </span>
                                <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#9BE7B8] px-2 py-0.5 text-[10px] uppercase md:text-xs">
                                    {matchPct !== null
                                        ? `Standards Match: ${matchPct}%`
                                        : 'Marites Verdict'}
                                </span>
                            </div>

                            {/* 3D Flippable Scenario Card (with EN / TL Translator) */}
                            <div className="chikata-flip-scene w-full">
                                <div
                                    className={`chikata-flip-card relative grid ${
                                        flipped.flag ? 'is-flipped' : ''
                                    }`}
                                >
                                    {/* Front Face (Original Bisaya/Taglish) */}
                                    <div
                                        className={`chikata-flip-face chikata-flip-front chikata-paper col-start-1 row-start-1 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] bg-[#FBE37A] shadow-[3px_3px_0_#1A1D1A] ${
                                            isExpanded
                                                ? 'p-4 sm:p-7 md:p-9'
                                                : 'p-3.5'
                                        }`}
                                    >
                                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-black uppercase">
                                            <span className="rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-3 py-1 text-[11px] sm:text-xs">
                                                Scenario
                                            </span>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={
                                                        loadingKey === 'flag'
                                                    }
                                                    onClick={() =>
                                                        void translateTo(
                                                            'flag',
                                                            scenario,
                                                            'en',
                                                        )
                                                    }
                                                    className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FFFDF5] px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs"
                                                >
                                                    <Languages
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        strokeWidth={2.5}
                                                    />
                                                    <span>
                                                        {loadingKey === 'flag'
                                                            ? 'Translating...'
                                                            : 'English'}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        loadingKey === 'flag'
                                                    }
                                                    onClick={() =>
                                                        void translateTo(
                                                            'flag',
                                                            scenario,
                                                            'tl',
                                                        )
                                                    }
                                                    className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#9BE7B8] px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs"
                                                >
                                                    <Languages
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        strokeWidth={2.5}
                                                    />
                                                    <span>
                                                        {loadingKey === 'flag'
                                                            ? 'Translating...'
                                                            : 'Tagalog'}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                        <p
                                            className={`leading-snug font-black text-[#1A1D1A] ${
                                                isExpanded
                                                    ? 'text-base sm:text-2xl md:text-3xl'
                                                    : 'text-sm font-extrabold'
                                            }`}
                                        >
                                            &ldquo;{scenario}&rdquo;
                                        </p>
                                    </div>

                                    {/* Back Face (English / Tagalog Translation) */}
                                    <div
                                        className={`chikata-flip-face chikata-flip-back chikata-paper col-start-1 row-start-1 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] bg-[#A8DCFF] shadow-[3px_3px_0_#1A1D1A] ${
                                            isExpanded
                                                ? 'p-4 sm:p-7 md:p-9'
                                                : 'p-3.5'
                                        }`}
                                    >
                                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 font-black uppercase">
                                            <span className="rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-3 py-1 text-[11px] sm:text-xs">
                                                {activeLang.flag === 'tl'
                                                    ? 'Tagalog'
                                                    : 'English'}
                                            </span>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={
                                                        loadingKey === 'flag'
                                                    }
                                                    onClick={() =>
                                                        void translateTo(
                                                            'flag',
                                                            scenario,
                                                            activeLang.flag ===
                                                                'tl'
                                                                ? 'en'
                                                                : 'tl',
                                                        )
                                                    }
                                                    className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#9BE7B8] px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs"
                                                >
                                                    <Languages
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        strokeWidth={2.5}
                                                    />
                                                    <span>
                                                        {loadingKey === 'flag'
                                                            ? 'Translating...'
                                                            : activeLang.flag ===
                                                                'tl'
                                                              ? 'English'
                                                              : 'Tagalog'}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        resetFlip('flag')
                                                    }
                                                    className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FBE37A] px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs"
                                                >
                                                    <Languages
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        strokeWidth={2.5}
                                                    />
                                                    <span>Original</span>
                                                </button>
                                            </div>
                                        </div>
                                        <p
                                            className={`leading-snug font-black text-[#1A1D1A] ${
                                                isExpanded
                                                    ? 'text-base sm:text-2xl md:text-3xl'
                                                    : 'text-sm font-extrabold'
                                            }`}
                                        >
                                            &ldquo;
                                            {translations.flag ?? scenario}
                                            &rdquo;
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Red Flag vs Green Flag Vote Buttons */}
                            <div
                                className={`grid grid-cols-2 ${
                                    isExpanded ? 'gap-3 md:gap-5' : 'gap-2.5'
                                }`}
                            >
                                {(
                                    [
                                        {
                                            key: 'red',
                                            label: 'Red Flag',
                                            bg: 'bg-[#E84C3D] text-[#FFFDF5]',
                                            faded: 'bg-[#FFD6E8] text-[#1A1D1A] opacity-55',
                                        },
                                        {
                                            key: 'green',
                                            label: 'Green Flag',
                                            bg: 'bg-[#9BE7B8] text-[#1A1D1A]',
                                            faded: 'bg-[#FDF6E3] text-[#1A1D1A] opacity-55',
                                        },
                                    ] as const
                                ).map((opt) => {
                                    const pickedByMe =
                                        flag.myChoice === opt.key;
                                    const pickedByPartner =
                                        bothPicked &&
                                        flag.partnerChoice === opt.key;
                                    return (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            disabled={flag.myChoice !== null}
                                            onClick={() => onPickFlag(opt.key)}
                                            className={`chikata-btn chikata-paper flex flex-col items-center justify-center gap-1.5 rounded-2xl font-black uppercase disabled:cursor-default ${
                                                isExpanded
                                                    ? 'min-h-[82px] px-3 py-4 text-sm sm:min-h-[110px] sm:text-base md:min-h-[130px] md:text-xl'
                                                    : 'min-h-[68px] px-2.5 py-3 text-xs'
                                            } ${
                                                pickedByMe
                                                    ? `${opt.bg} ring-2 ring-[#1A1D1A] ring-offset-2`
                                                    : flag.myChoice !== null
                                                      ? opt.faded
                                                      : opt.bg
                                            }`}
                                        >
                                            <span className="inline-flex items-center gap-1.5">
                                                <Flag
                                                    className={
                                                        isExpanded
                                                            ? 'h-5 w-5 md:h-6 md:w-6'
                                                            : 'h-4 w-4'
                                                    }
                                                    strokeWidth={2.5}
                                                />
                                                <span>{opt.label}</span>
                                            </span>
                                            {bothPicked && (
                                                <span className="flex flex-wrap justify-center gap-1 text-[10px] font-black text-[#1A1D1A] uppercase">
                                                    {pickedByMe && (
                                                        <span className="rounded border border-[#1A1D1A] bg-[#FFFDF5] px-1.5 py-0.5">
                                                            You
                                                        </span>
                                                    )}
                                                    {pickedByPartner && (
                                                        <span className="rounded border border-[#1A1D1A] bg-[#FBE37A] px-1.5 py-0.5">
                                                            {partnerLabel}
                                                        </span>
                                                    )}
                                                </span>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Reveal Banner & Next Button */}
                            <div className="flex items-center justify-between gap-2">
                                {bothPicked ? (
                                    <span
                                        className={`rounded-xl border-2 border-[#1A1D1A] px-3 py-1 text-xs font-black uppercase shadow-[2px_2px_0_#1A1D1A] md:px-4 md:py-2 md:text-sm ${
                                            sameStandards
                                                ? 'bg-[#9BE7B8]'
                                                : 'bg-[#FBE37A]'
                                        }`}
                                    >
                                        {sameStandards
                                            ? 'Same Standards!'
                                            : 'Debate Time!'}
                                    </span>
                                ) : (
                                    <span className="text-xs font-extrabold text-[#1A1D1A]/75 md:text-sm">
                                        {flag.myChoice
                                            ? `Waiting for ${partnerLabel}...`
                                            : flag.partnerChoice
                                              ? `${partnerLabel} voted! Your turn.`
                                              : 'Vote Red or Green Flag!'}
                                    </span>
                                )}
                                <button
                                    type="button"
                                    disabled={!bothPicked}
                                    onClick={onNextFlag}
                                    title={
                                        bothPicked
                                            ? 'Next scenario'
                                            : 'Both players must vote first'
                                    }
                                    className="chikata-btn rounded-xl bg-[#A8DCFF] px-3.5 py-1.5 text-xs font-black uppercase disabled:cursor-not-allowed disabled:opacity-45 md:px-5 md:py-2 md:text-sm"
                                >
                                    {bothPicked
                                        ? 'Next →'
                                        : 'Vote First'}
                                </button>
                            </div>
                        </div>
                    );
                })()}

                {/* 1. Bato-Bato-Pik */}
                {!showMenu && activeGame === 'rps' && (
                    <div
                        className={`mx-auto flex w-full flex-col ${
                            isExpanded
                                ? 'max-w-xl gap-5 md:max-w-3xl md:gap-6 lg:max-w-4xl'
                                : 'gap-3'
                        }`}
                    >
                        {/* Clean Scoreboard Bar */}
                        <div
                            className={`flex items-center justify-between rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] font-black shadow-[2px_2px_0_#1A1D1A] ${
                                isExpanded
                                    ? 'px-4 py-2.5 text-sm sm:text-base md:px-6 md:py-3.5 md:text-lg'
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
                                                        ? 'gap-2.5 py-7 text-sm sm:py-9 sm:text-base md:py-12 md:text-lg lg:py-16 lg:text-xl'
                                                        : 'gap-1 py-2.5 text-xs'
                                                } ${
                                                    selected
                                                        ? `${item.bg} ring-2 ring-[var(--chikata-primary)] ring-offset-1`
                                                        : rps.myChoice !== null
                                                          ? 'bg-[#FDF6E3] opacity-40'
                                                          : item.bg
                                                }`}
                                            >
                                                <HandIcon
                                                    choice={item.value}
                                                    className={
                                                        isExpanded
                                                            ? 'h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 lg:h-24 lg:w-24'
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

                {/* 2. Tic-Tac-Toe (Full-Height 3x3 Board Left + 3-Box Status/Score HUD Right) */}
                {!showMenu && activeGame === 'ttt' && (
                    <div className="flex h-full min-h-0 w-full flex-col gap-2.5 sm:flex-row sm:items-stretch sm:gap-3.5">
                        {/* Left Stage: Fluid Full-Width & Full-Height 3x3 Board */}
                        <div className="flex min-h-0 min-w-0 grow items-stretch justify-center">
                            <div className="chikata-dots grid h-full w-full grid-cols-3 grid-rows-3 gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[var(--chikata-primary)] p-2.5 shadow-[4px_4px_0_#1A1D1A] sm:gap-3 sm:p-3.5">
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
                                            aria-label={
                                                cell
                                                    ? `Cell ${idx + 1}: ${cell}`
                                                    : `Place ${ttt.myMark} on cell ${idx + 1}`
                                            }
                                            onClick={() => onPlayTtt(idx)}
                                            className={`flex h-full w-full items-center justify-center rounded-xl border-2 border-[#1A1D1A] text-3xl font-black shadow-[2px_2px_0_#1A1D1A] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBE37A] sm:text-5xl md:text-6xl ${
                                                cell === 'X'
                                                    ? 'bg-[#FFD6E8] text-[#E84C3D]'
                                                    : cell === 'O'
                                                      ? 'bg-[#9BE7B8] text-[var(--chikata-primary)]'
                                                      : canClick
                                                        ? 'cursor-pointer bg-[#FFFDF5] hover:bg-[#FBE37A]'
                                                        : 'bg-[#FDF6E3] opacity-85'
                                            }`}
                                        >
                                            {cell ?? ''}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Right Column: 3-Box Stacked HUD (Turn Status + You Score + Stranger Score) */}
                        <div className="grid shrink-0 grid-cols-3 gap-2 sm:w-44 sm:grid-cols-1 sm:grid-rows-3 sm:gap-3 md:w-52">
                            {/* Box 1: Accessible Turn / Winner Status */}
                            <div
                                role="status"
                                aria-live="polite"
                                className={`flex min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:gap-1.5 sm:p-3.5 ${
                                    ttt.winner
                                        ? ttt.winner === ttt.myMark
                                            ? 'bg-[#9BE7B8]'
                                            : ttt.winner === 'draw'
                                              ? 'bg-[#FBE37A]'
                                              : 'bg-[#FFD6E8]'
                                        : ttt.turn === ttt.myMark
                                          ? 'bg-[#9BE7B8]'
                                          : 'bg-[#FDF6E3]'
                                }`}
                            >
                                <span className="max-w-full truncate text-[9px] font-extrabold tracking-wider text-[#1A1D1A]/70 uppercase sm:text-[10px]">
                                    {ttt.winner ? 'Match Over' : 'Turn Status'}
                                </span>
                                {ttt.winner ? (
                                    <>
                                        <span className="max-w-full truncate text-[11px] font-black tracking-wide uppercase sm:text-base">
                                            {ttt.winner === ttt.myMark
                                                ? 'You Win!'
                                                : ttt.winner === 'draw'
                                                  ? 'Draw!'
                                                  : 'You Lose!'}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={onResetTtt}
                                            className="chikata-btn mt-0.5 inline-flex items-center gap-1 rounded-xl bg-[#FBE37A] px-2.5 py-1 text-[10px] font-black uppercase sm:px-3.5 sm:py-1.5 sm:text-xs"
                                        >
                                            <RotateCcw
                                                className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                                                strokeWidth={2.5}
                                            />
                                            <span>Again</span>
                                        </button>
                                    </>
                                ) : (
                                    <span
                                        className={`inline-flex max-w-full min-w-0 flex-wrap items-center justify-center gap-1 text-center leading-tight font-black tracking-wide text-[#1A1D1A] uppercase sm:gap-1.5 ${
                                            ttt.turn === ttt.myMark
                                                ? 'text-[10.5px] sm:text-base'
                                                : turnTextSizeClass
                                        }`}
                                    >
                                        {ttt.turn === ttt.myMark && (
                                            <span
                                                aria-hidden="true"
                                                className="h-2 w-2 shrink-0 animate-pulse rounded-full border border-[#1A1D1A] bg-[var(--chikata-primary)] sm:h-2.5 sm:w-2.5"
                                            />
                                        )}
                                        <span className="break-words">
                                            {ttt.turn === ttt.myMark
                                                ? 'Your Turn'
                                                : `${partnerLabel}'s Turn`}
                                        </span>
                                    </span>
                                )}
                            </div>

                            {/* Box 2: You Score Card */}
                            <div
                                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:p-3.5 ${
                                    ttt.turn === ttt.myMark && !ttt.winner
                                        ? 'bg-[#FBE37A] ring-2 ring-[var(--chikata-primary)] ring-offset-1'
                                        : 'bg-[#FFFDF5]'
                                }`}
                            >
                                <span className="max-w-full rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FBE37A] px-1.5 py-0.5 text-[9.5px] leading-tight font-black tracking-wide uppercase sm:px-2 sm:text-xs">
                                    You ({ttt.myMark})
                                </span>
                                <span className="text-xl leading-tight font-black text-[#1A1D1A] sm:text-4xl">
                                    {ttt.myScore}
                                </span>
                                <span className="hidden text-[10px] font-bold text-[#1A1D1A]/65 uppercase sm:inline">
                                    Wins
                                </span>
                            </div>

                            {/* Box 3: Partner Score Card */}
                            <div
                                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:p-3.5 ${
                                    ttt.turn !== ttt.myMark && !ttt.winner
                                        ? 'bg-[#FFD6E8] ring-2 ring-[#1A1D1A] ring-offset-1'
                                        : 'bg-[#FFFDF5]'
                                }`}
                            >
                                <span
                                    className={`max-w-full rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FFD6E8] px-1.5 py-0.5 text-center leading-tight font-black tracking-wide break-words uppercase sm:px-2 ${partnerNameSizeClass}`}
                                >
                                    {partnerLabel} (
                                    {ttt.myMark === 'X' ? 'O' : 'X'})
                                </span>
                                <span className="text-xl leading-tight font-black text-[#1A1D1A] sm:text-4xl">
                                    {ttt.partnerScore}
                                </span>
                                <span className="hidden text-[10px] font-bold text-[#1A1D1A]/65 uppercase sm:inline">
                                    Wins
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* 3. Pinoy Truth or Dare */}
                {!showMenu && activeGame === 'tod' && (
                    <div
                        className={`mx-auto flex w-full flex-col ${
                            isExpanded
                                ? 'max-w-xl gap-5 md:max-w-3xl md:gap-6 lg:max-w-4xl'
                                : 'gap-3'
                        }`}
                    >
                        {todThinking ? (
                            <div
                                className={`chikata-paper relative flex flex-col items-center justify-center gap-2.5 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] text-center shadow-[3px_3px_0_#1A1D1A] ${
                                    isExpanded
                                        ? 'min-h-[140px] p-6 sm:p-8 md:min-h-[210px] md:p-10'
                                        : 'min-h-[96px] p-4'
                                } ${
                                    todThinking === 'truth'
                                        ? 'bg-[#A8DCFF]'
                                        : 'bg-[#FFD6E8]'
                                }`}
                            >
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] shadow-[2px_2px_0_#1A1D1A] md:h-12 md:w-12">
                                    <Loader2
                                        className="h-5 w-5 animate-spin text-[var(--chikata-primary)] md:h-6 md:w-6"
                                        strokeWidth={2.5}
                                    />
                                </div>
                                <p
                                    className={`font-black text-[#1A1D1A] ${
                                        isExpanded
                                            ? 'text-sm sm:text-lg md:text-2xl'
                                            : 'text-xs'
                                    }`}
                                >
                                    {todThinking === 'truth'
                                        ? 'Thinking of a Truth...'
                                        : 'Thinking of a Dare...'}
                                </p>
                            </div>
                        ) : tod.prompt ? (
                            <div className="chikata-flip-scene w-full">
                                <div
                                    className={`chikata-flip-card relative grid ${
                                        flipped.tod ? 'is-flipped' : ''
                                    }`}
                                >
                                    {/* Front Face (Original) */}
                                    <div
                                        className={`chikata-flip-face chikata-flip-front chikata-paper col-start-1 row-start-1 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] shadow-[3px_3px_0_#1A1D1A] ${
                                            isExpanded
                                                ? 'p-5 sm:p-8 md:p-10 lg:p-12'
                                                : 'p-3.5'
                                        } ${
                                            tod.mode === 'truth'
                                                ? 'bg-[#A8DCFF]'
                                                : 'bg-[#FFD6E8]'
                                        }`}
                                    >
                                        <div
                                            className={`mb-2.5 flex flex-wrap items-center justify-between gap-1.5 font-black uppercase ${
                                                isExpanded
                                                    ? 'text-xs md:text-sm'
                                                    : 'text-[10px]'
                                            }`}
                                        >
                                            <div className="flex items-center gap-1.5">
                                                <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#FFFDF5] px-2.5 py-0.5">
                                                    {tod.mode}
                                                </span>
                                                <span className="rounded-lg border border-[#1A1D1A] bg-[#FFFDF5]/80 px-2 py-0.5">
                                                    {tod.pickedBy === 'self'
                                                        ? 'You picked'
                                                        : `${partnerLabel} picked`}
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={
                                                        loadingKey === 'tod'
                                                    }
                                                    onClick={() =>
                                                        void translateTo(
                                                            'tod',
                                                            tod.prompt!,
                                                            'en',
                                                        )
                                                    }
                                                    className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FBE37A] px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs"
                                                >
                                                    <Languages
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        strokeWidth={2.5}
                                                    />
                                                    <span>
                                                        {loadingKey === 'tod'
                                                            ? 'Translating...'
                                                            : 'English'}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        loadingKey === 'tod'
                                                    }
                                                    onClick={() =>
                                                        void translateTo(
                                                            'tod',
                                                            tod.prompt!,
                                                            'tl',
                                                        )
                                                    }
                                                    className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#9BE7B8] px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs"
                                                >
                                                    <Languages
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        strokeWidth={2.5}
                                                    />
                                                    <span>
                                                        {loadingKey === 'tod'
                                                            ? 'Translating...'
                                                            : 'Tagalog'}
                                                    </span>
                                                </button>
                                            </div>
                                        </div>
                                        <p
                                            className={`leading-snug font-black text-[#1A1D1A] ${
                                                isExpanded
                                                    ? 'text-lg sm:text-2xl md:text-3xl lg:text-4xl'
                                                    : 'text-sm font-extrabold'
                                            }`}
                                        >
                                            {tod.prompt}
                                        </p>
                                    </div>

                                    {/* Back Face (Translated English / Tagalog) */}
                                    <div
                                        className={`chikata-flip-face chikata-flip-back chikata-paper col-start-1 row-start-1 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] bg-[#9BE7B8] shadow-[3px_3px_0_#1A1D1A] ${
                                            isExpanded
                                                ? 'p-5 sm:p-8 md:p-10 lg:p-12'
                                                : 'p-3.5'
                                        }`}
                                    >
                                        <div
                                            className={`mb-2.5 flex flex-wrap items-center justify-between gap-1.5 font-black uppercase ${
                                                isExpanded
                                                    ? 'text-xs md:text-sm'
                                                    : 'text-[10px]'
                                            }`}
                                        >
                                            <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#FFFDF5] px-2.5 py-0.5">
                                                {activeLang.tod === 'tl'
                                                    ? 'Tagalog'
                                                    : 'English'}
                                            </span>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={
                                                        loadingKey === 'tod'
                                                    }
                                                    onClick={() =>
                                                        void translateTo(
                                                            'tod',
                                                            tod.prompt!,
                                                            activeLang.tod ===
                                                                'tl'
                                                                ? 'en'
                                                                : 'tl',
                                                        )
                                                    }
                                                    className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#A8DCFF] px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs"
                                                >
                                                    <Languages
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        strokeWidth={2.5}
                                                    />
                                                    <span>
                                                        {loadingKey === 'tod'
                                                            ? 'Translating...'
                                                            : activeLang.tod ===
                                                                'tl'
                                                              ? 'English'
                                                              : 'Tagalog'}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        resetFlip('tod')
                                                    }
                                                    className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FBE37A] px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs"
                                                >
                                                    <Languages
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        strokeWidth={2.5}
                                                    />
                                                    <span>Original</span>
                                                </button>
                                            </div>
                                        </div>
                                        <p
                                            className={`leading-snug font-black text-[#1A1D1A] ${
                                                isExpanded
                                                    ? 'text-lg sm:text-2xl md:text-3xl lg:text-4xl'
                                                    : 'text-sm font-extrabold'
                                            }`}
                                        >
                                            {translations.tod ?? tod.prompt}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div
                                className={`chikata-paper relative rounded-2xl border-2 border-dashed border-[#1A1D1A]/40 bg-[#FDF6E3] text-center font-extrabold text-[#1A1D1A]/75 ${
                                    isExpanded
                                        ? 'px-6 py-10 text-base md:py-16 md:text-xl'
                                        : 'px-3 py-3 text-xs'
                                }`}
                            >
                                Pick Truth or Dare—lalabas sa screen ninyo duha!
                            </div>
                        )}

                        <div
                            className={`grid grid-cols-2 ${
                                isExpanded ? 'gap-4 md:gap-6' : 'gap-2.5'
                            }`}
                        >
                            <button
                                type="button"
                                disabled={
                                    todCooldown > 0 || todThinking !== null
                                }
                                onClick={() => handleDrawTod('truth')}
                                className={`chikata-btn chikata-paper relative inline-flex items-center justify-center gap-2 rounded-2xl bg-[#A8DCFF] font-black text-[#1A1D1A] uppercase disabled:cursor-not-allowed disabled:opacity-55 ${
                                    isExpanded
                                        ? 'py-4 text-sm sm:text-base md:py-6 md:text-lg'
                                        : 'py-2.5 text-xs'
                                }`}
                            >
                                <Sparkles
                                    className={
                                        isExpanded
                                            ? 'h-5 w-5 md:h-6 md:w-6'
                                            : 'h-3.5 w-3.5'
                                    }
                                    strokeWidth={2.5}
                                />
                                <span>
                                    {todThinking === 'truth'
                                        ? 'Thinking...'
                                        : todCooldown > 0
                                          ? `Truth (${todCooldown}s)`
                                          : 'Truth'}
                                </span>
                            </button>
                            <button
                                type="button"
                                disabled={
                                    todCooldown > 0 || todThinking !== null
                                }
                                onClick={() => handleDrawTod('dare')}
                                className={`chikata-btn chikata-paper relative inline-flex items-center justify-center gap-2 rounded-2xl bg-[#FFD6E8] font-black text-[#1A1D1A] uppercase disabled:cursor-not-allowed disabled:opacity-55 ${
                                    isExpanded
                                        ? 'py-4 text-sm sm:text-base md:py-6 md:text-lg'
                                        : 'py-2.5 text-xs'
                                }`}
                            >
                                <Flame
                                    className={
                                        isExpanded
                                            ? 'h-5 w-5 md:h-6 md:w-6'
                                            : 'h-3.5 w-3.5'
                                    }
                                    strokeWidth={2.5}
                                />
                                <span>
                                    {todThinking === 'dare'
                                        ? 'Thinking...'
                                        : todCooldown > 0
                                          ? `Dare (${todCooldown}s)`
                                          : 'Dare'}
                                </span>
                            </button>
                        </div>
                    </div>
                )}

                {/* 4. Real-Time 2-Player Chess (Full-Height 8x8 Board Left + 3-Box Status/Score HUD Right) */}
                {!showMenu && activeGame === 'chess' && (
                    <div className="flex h-full min-h-0 w-full flex-col gap-2.5 sm:flex-row sm:items-stretch sm:gap-3.5">
                        {/* Left Stage: Full-Fit 8x8 Chessboard (zero bottom cutoff!) */}
                        <div className="flex min-h-0 min-w-0 grow items-center justify-center">
                            <div className="chikata-dots flex aspect-square h-full max-h-full w-auto max-w-full rounded-2xl border-2 border-[#1A1D1A] bg-[var(--chikata-primary)] p-1.5 shadow-[4px_4px_0_#1A1D1A] sm:p-2.5">
                                <div className="grid h-full w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-xl border-2 border-[#1A1D1A]">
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
                                                chessLegalTargets.includes(
                                                    sqIdx,
                                                );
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
                                                    className={`relative flex h-full w-full items-center justify-center text-xl leading-none select-none sm:text-3xl md:text-4xl lg:text-5xl ${
                                                        isSelected
                                                            ? 'bg-[#FBE37A]'
                                                            : isLastMove
                                                              ? isDarkSquare
                                                                  ? 'bg-[#9BE7B8]'
                                                                  : 'bg-[#FFF3B0]'
                                                              : isDarkSquare
                                                                ? 'bg-[var(--chikata-board-dark)]'
                                                                : 'bg-[#FDF6E3]'
                                                    }`}
                                                >
                                                    {piece && (
                                                        <span
                                                            className={
                                                                piece.color ===
                                                                'w'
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
                                                                    ? 'inset-0.5 border-2 border-[#E84C3D] sm:border-[3px]'
                                                                    : 'h-2 w-2 border border-[#1A1D1A] bg-[#FBE37A] sm:h-2.5 sm:w-2.5'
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

                        {/* Right Column: 3-Box Stacked HUD (Turn / Check Status + You Score + Stranger Score) */}
                        <div className="grid shrink-0 grid-cols-3 gap-2 sm:w-44 sm:grid-cols-1 sm:grid-rows-3 sm:gap-3 md:w-52">
                            {/* Box 1 (M): Accessible Turn / Check / Winner Status */}
                            <div
                                role="status"
                                aria-live="polite"
                                className={`flex min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:gap-1.5 sm:p-3.5 ${
                                    chess.winner
                                        ? chess.winner === chess.myColor
                                            ? 'bg-[#9BE7B8]'
                                            : chess.winner === 'draw'
                                              ? 'bg-[#FBE37A]'
                                              : 'bg-[#FFD6E8]'
                                        : chess.inCheck
                                          ? 'bg-[#E84C3D] text-[#FFFDF5]'
                                          : chess.turn === chess.myColor
                                            ? 'bg-[#9BE7B8]'
                                            : 'bg-[#FDF6E3]'
                                }`}
                            >
                                <span
                                    className={`max-w-full truncate text-[9px] font-extrabold tracking-wider uppercase sm:text-[10px] ${
                                        chess.inCheck && !chess.winner
                                            ? 'text-[#FFFDF5]/85'
                                            : 'text-[#1A1D1A]/70'
                                    }`}
                                >
                                    {chess.winner ? 'Match Over' : 'Turn Status'}
                                </span>
                                {chess.winner ? (
                                    <>
                                        <span className="max-w-full truncate text-[11px] font-black tracking-wide uppercase sm:text-base">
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
                                            className="chikata-btn mt-0.5 inline-flex items-center gap-1 rounded-xl bg-[#FBE37A] px-2.5 py-1 text-[10px] font-black text-[#1A1D1A] uppercase sm:px-3.5 sm:py-1.5 sm:text-xs"
                                        >
                                            <RotateCcw
                                                className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                                                strokeWidth={2.5}
                                            />
                                            <span>Again</span>
                                        </button>
                                    </>
                                ) : (
                                    <span
                                        className={`inline-flex max-w-full min-w-0 flex-wrap items-center justify-center gap-1 text-center leading-tight font-black tracking-wide uppercase sm:gap-1.5 ${
                                            chess.inCheck ||
                                            chess.turn === chess.myColor
                                                ? 'text-[10.5px] sm:text-base'
                                                : turnTextSizeClass
                                        }`}
                                    >
                                        {chess.turn === chess.myColor &&
                                            !chess.inCheck && (
                                                <span
                                                    aria-hidden="true"
                                                    className="h-2 w-2 shrink-0 animate-pulse rounded-full border border-[#1A1D1A] bg-[var(--chikata-primary)] sm:h-2.5 sm:w-2.5"
                                                />
                                            )}
                                        <span className="break-words">
                                            {chess.inCheck
                                                ? 'Check!'
                                                : chess.turn === chess.myColor
                                                  ? 'Your Turn'
                                                  : `${partnerLabel}'s Turn`}
                                        </span>
                                    </span>
                                )}
                            </div>

                            {/* Box 2 (U): You Score & Side Card */}
                            <div
                                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:p-3.5 ${
                                    chess.turn === chess.myColor &&
                                    !chess.winner
                                        ? 'bg-[#FBE37A] ring-2 ring-[var(--chikata-primary)] ring-offset-1'
                                        : 'bg-[#FFFDF5]'
                                }`}
                            >
                                <span className="max-w-full rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FBE37A] px-1.5 py-0.5 text-[9.5px] leading-tight font-black tracking-wide uppercase sm:px-2 sm:text-xs">
                                    You ({chess.myColor === 'w' ? 'W' : 'B'})
                                </span>
                                <span className="text-xl leading-tight font-black text-[#1A1D1A] sm:text-4xl">
                                    {chess.myScore}
                                </span>
                                <span className="hidden text-[10px] font-bold text-[#1A1D1A]/65 uppercase sm:inline">
                                    Wins
                                </span>
                            </div>

                            {/* Box 3 (S): Stranger / Partner Score & Side Card */}
                            <div
                                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:p-3.5 ${
                                    chess.turn !== chess.myColor &&
                                    !chess.winner
                                        ? 'bg-[#FFD6E8] ring-2 ring-[#1A1D1A] ring-offset-1'
                                        : 'bg-[#FFFDF5]'
                                }`}
                            >
                                <span
                                    className={`max-w-full rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FFD6E8] px-1.5 py-0.5 text-center leading-tight font-black tracking-wide break-words uppercase sm:px-2 ${partnerNameSizeClass}`}
                                >
                                    {partnerLabel} (
                                    {chess.myColor === 'w' ? 'B' : 'W'})
                                </span>
                                <span className="text-xl leading-tight font-black text-[#1A1D1A] sm:text-4xl">
                                    {chess.partnerScore}
                                </span>
                                <span className="hidden text-[10px] font-bold text-[#1A1D1A]/65 uppercase sm:inline">
                                    Wins
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* 5. Pinoy Henyo (Guess the Word!) */}
                {!showMenu && activeGame === 'henyo' && (
                    <div
                        className={`mx-auto flex w-full flex-col ${
                            isExpanded
                                ? 'max-w-xl gap-2.5 sm:gap-4 md:max-w-3xl md:gap-6 lg:max-w-4xl'
                                : 'gap-2.5'
                        }`}
                    >
                        <div
                            className={`flex items-center justify-between gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] font-black shadow-[2px_2px_0_#1A1D1A] ${
                                isExpanded
                                    ? 'px-3 py-1.5 text-[11px] sm:px-4 sm:py-2 sm:text-sm md:px-6 md:py-3 md:text-base'
                                    : 'px-3 py-1.5 text-[11px]'
                            }`}
                        >
                            <span>
                                You {henyo.myScore} – {henyo.partnerScore}{' '}
                                {partnerLabel}
                            </span>
                            <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#A8DCFF] px-2 py-0.5 text-[10px] uppercase md:text-xs">
                                {henyo.amClueGiver ? 'Ikaw ang Clue' : 'Ikaw ang Hula'}
                            </span>
                        </div>

                        <div className="chikata-flip-scene w-full">
                            <div
                                className={`chikata-flip-card relative grid ${
                                    flipped.henyo ? 'is-flipped' : ''
                                }`}
                            >
                                <div
                                    className={`chikata-flip-face chikata-flip-front chikata-paper col-start-1 row-start-1 flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-[#1A1D1A] text-center shadow-[3px_3px_0_#1A1D1A] sm:gap-2 ${
                                        isExpanded
                                            ? 'min-h-[112px] p-3.5 sm:min-h-[150px] sm:p-6 md:min-h-[240px] md:p-10'
                                            : 'min-h-[100px] p-3.5'
                                    } ${
                                        henyo.amClueGiver
                                            ? 'bg-[#FBE37A]'
                                            : 'bg-[#A8DCFF]'
                                    }`}
                                >
                                    {henyo.word ? (
                                        henyo.amClueGiver ? (
                                            <>
                                                <div className="flex flex-wrap items-center justify-center gap-2">
                                                    <span className="rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-3 py-1 text-[11px] font-black uppercase sm:text-xs">
                                                        Category:{' '}
                                                        {henyo.category}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            loadingKey ===
                                                            'henyo'
                                                        }
                                                        onClick={() =>
                                                            void translateTo(
                                                                'henyo',
                                                                `${henyo.word} (${henyo.category})`,
                                                                'en',
                                                            )
                                                        }
                                                        className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#9BE7B8] px-3 py-1.5 text-[11px] font-black uppercase sm:text-xs"
                                                    >
                                                        <Languages
                                                            className="h-3.5 w-3.5 shrink-0"
                                                            strokeWidth={2.5}
                                                        />
                                                        <span>
                                                            {loadingKey ===
                                                            'henyo'
                                                                ? 'Translating...'
                                                                : 'English'}
                                                        </span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            loadingKey ===
                                                            'henyo'
                                                        }
                                                        onClick={() =>
                                                            void translateTo(
                                                                'henyo',
                                                                `${henyo.word} (${henyo.category})`,
                                                                'tl',
                                                            )
                                                        }
                                                        className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#A8DCFF] px-3 py-1.5 text-[11px] font-black uppercase sm:text-xs"
                                                    >
                                                        <Languages
                                                            className="h-3.5 w-3.5 shrink-0"
                                                            strokeWidth={2.5}
                                                        />
                                                        <span>
                                                            {loadingKey ===
                                                            'henyo'
                                                                ? 'Translating...'
                                                                : 'Tagalog'}
                                                        </span>
                                                    </button>
                                                </div>
                                                <p
                                                    className={`font-black tracking-tight text-[#1A1D1A] ${
                                                        isExpanded
                                                            ? 'text-2xl sm:text-3xl md:text-5xl'
                                                            : 'text-xl'
                                                    }`}
                                                >
                                                    {henyo.word}
                                                </p>
                                                <p className="text-[11px] font-bold text-[#1A1D1A]/75 md:text-sm">
                                                    Tubag ra og &quot;Oo&quot;,
                                                    &quot;Dili&quot;, o
                                                    &quot;Pwede&quot;!
                                                </p>
                                            </>
                                        ) : (
                                            <>
                                                <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#FFFDF5] px-2.5 py-0.5 text-[10px] font-black uppercase md:text-xs">
                                                    Category: {henyo.category}
                                                </span>
                                                <p
                                                    className={`font-black text-[#1A1D1A] ${
                                                        isExpanded
                                                            ? 'text-xl sm:text-2xl md:text-4xl'
                                                            : 'text-base'
                                                    }`}
                                                >
                                                    Secret Word Ready!
                                                </p>
                                                <p className="text-[11px] font-bold text-[#1A1D1A]/75 md:text-sm">
                                                    Pangutana sa video call:
                                                    &quot;Pagkaon ba ni?&quot;
                                                </p>
                                            </>
                                        )
                                    ) : (
                                        <p className="text-xs font-extrabold text-[#1A1D1A]/80 md:text-lg">
                                            {henyo.amClueGiver
                                                ? 'Tap "New Word" para makita nimo ang secret Pinoy word!'
                                                : `Waiting for ${partnerLabel} to draw a secret word...`}
                                        </p>
                                    )}
                                </div>

                                <div
                                    className={`chikata-flip-face chikata-flip-back chikata-paper col-start-1 row-start-1 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[#9BE7B8] text-center shadow-[3px_3px_0_#1A1D1A] ${
                                        isExpanded
                                            ? 'min-h-[112px] p-3.5 sm:min-h-[150px] sm:p-6 md:min-h-[240px] md:p-10'
                                            : 'min-h-[100px] p-3.5'
                                    }`}
                                >
                                    <div className="flex flex-wrap items-center justify-center gap-2">
                                        <span className="rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-3 py-1 text-[11px] font-black uppercase sm:text-xs">
                                            {activeLang.henyo === 'tl'
                                                ? 'Tagalog'
                                                : 'English'}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={loadingKey === 'henyo'}
                                            onClick={() =>
                                                void translateTo(
                                                    'henyo',
                                                    `${henyo.word ?? ''} (${henyo.category ?? ''})`,
                                                    activeLang.henyo === 'tl'
                                                        ? 'en'
                                                        : 'tl',
                                                )
                                            }
                                            className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#A8DCFF] px-3 py-1.5 text-[11px] font-black uppercase sm:text-xs"
                                        >
                                            <Languages
                                                className="h-3.5 w-3.5 shrink-0"
                                                strokeWidth={2.5}
                                            />
                                            <span>
                                                {loadingKey === 'henyo'
                                                    ? 'Translating...'
                                                    : activeLang.henyo === 'tl'
                                                      ? 'English'
                                                      : 'Tagalog'}
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => resetFlip('henyo')}
                                            className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#FBE37A] px-3 py-1.5 text-[11px] font-black uppercase sm:text-xs"
                                        >
                                            <Languages
                                                className="h-3.5 w-3.5 shrink-0"
                                                strokeWidth={2.5}
                                            />
                                            <span>Original</span>
                                        </button>
                                    </div>
                                    <p
                                        className={`font-black text-[#1A1D1A] ${
                                            isExpanded
                                                ? 'text-xl sm:text-3xl md:text-4xl'
                                                : 'text-lg'
                                        }`}
                                    >
                                        {translations.henyo ?? henyo.word}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 md:gap-3">
                            {henyo.amClueGiver && (
                                <button
                                    type="button"
                                    onClick={onDrawHenyo}
                                    className={`chikata-btn rounded-xl bg-[#9BE7B8] font-black uppercase ${
                                        isExpanded
                                            ? 'px-3 py-1.5 text-[11px] sm:px-4 sm:py-2.5 sm:text-xs md:px-6 md:py-3.5 md:text-base'
                                            : 'px-3 py-1.5 text-[11px]'
                                    }`}
                                >
                                    {henyo.word ? 'Skip Word' : 'New Word'}
                                </button>
                            )}
                            {henyo.amClueGiver && henyo.word && (
                                <button
                                    type="button"
                                    onClick={onMarkHenyoCorrect}
                                    className={`chikata-btn inline-flex items-center gap-1 rounded-xl bg-[#FBE37A] font-black uppercase ${
                                        isExpanded
                                            ? 'px-3 py-1.5 text-[11px] sm:px-4 sm:py-2.5 sm:text-xs md:px-6 md:py-3.5 md:text-base'
                                            : 'px-3 py-1.5 text-[11px]'
                                    }`}
                                >
                                    <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={3} />
                                    Correct! (+1)
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={onSwapHenyo}
                                className={`chikata-btn inline-flex items-center gap-1 rounded-xl bg-[#FFD6E8] font-black uppercase ${
                                    isExpanded
                                        ? 'px-3 py-1.5 text-[11px] sm:px-4 sm:py-2.5 sm:text-xs md:px-6 md:py-3.5 md:text-base'
                                        : 'px-3 py-1.5 text-[11px]'
                                }`}
                            >
                                <RotateCcw className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.5} />
                                Swap
                            </button>
                        </div>
                    </div>
                )}

                {/* 6. Connect 4 (Fluid Full-Width & Full-Height 7x6 Board Left + 3-Box HUD Right) */}
                {!showMenu && activeGame === 'c4' && (
                    <div className="flex h-full min-h-0 w-full flex-col gap-2.5 sm:flex-row sm:items-stretch sm:gap-3.5">
                        {/* Left Stage: Fluid Full-Width & Full-Height 7x6 Connect 4 Board */}
                        <div className="flex min-h-0 min-w-0 grow items-stretch justify-center">
                            <div className="chikata-dots grid h-full w-full grid-cols-7 grid-rows-6 gap-1.5 rounded-2xl border-2 border-[#1A1D1A] bg-[var(--chikata-primary)] p-2 shadow-[4px_4px_0_#1A1D1A] sm:gap-2 sm:p-3">
                                {c4.board.map((cell, idx) => {
                                    const col = idx % CONNECT4_COLS;
                                    const canDrop =
                                        c4.winner === null &&
                                        c4.turn === c4.myDisc &&
                                        c4.board[col] === null;
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            disabled={!canDrop}
                                            onClick={() => onPlayC4(col)}
                                            aria-label={`Drop in column ${col + 1}`}
                                            className="flex h-full w-full items-center justify-center p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBE37A] disabled:cursor-default"
                                        >
                                            <span
                                                className={`aspect-square h-full max-h-full max-w-full rounded-full border-2 border-[#1A1D1A] transition ${
                                                    cell === 'R'
                                                        ? 'bg-[#E84C3D] shadow-[inset_0_-3px_0_rgba(0,0,0,0.22)]'
                                                        : cell === 'Y'
                                                          ? 'bg-[#FBE37A] shadow-[inset_0_-3px_0_rgba(0,0,0,0.16)]'
                                                          : canDrop
                                                            ? 'cursor-pointer bg-[#FFFDF5] hover:bg-[#9BE7B8]/80'
                                                            : 'bg-[#FDF6E3]/90'
                                                } ${
                                                    c4.lastIndex === idx
                                                        ? 'ring-3 ring-[#FFFDF5]'
                                                        : ''
                                                }`}
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Right Column: 3-Box Stacked HUD (Turn Status + You Score + Partner Score) */}
                        <div className="grid shrink-0 grid-cols-3 gap-2 sm:w-44 sm:grid-cols-1 sm:grid-rows-3 sm:gap-3 md:w-52">
                            {/* Box 1: Accessible Turn / Winner Status */}
                            <div
                                role="status"
                                aria-live="polite"
                                className={`flex min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:gap-1.5 sm:p-3.5 ${
                                    c4.winner
                                        ? c4.winner === c4.myDisc
                                            ? 'bg-[#9BE7B8]'
                                            : c4.winner === 'draw'
                                              ? 'bg-[#FBE37A]'
                                              : 'bg-[#FFD6E8]'
                                        : c4.turn === c4.myDisc
                                          ? 'bg-[#9BE7B8]'
                                          : 'bg-[#FDF6E3]'
                                }`}
                            >
                                <span className="max-w-full truncate text-[9px] font-extrabold tracking-wider text-[#1A1D1A]/70 uppercase sm:text-[10px]">
                                    {c4.winner ? 'Match Over' : 'Turn Status'}
                                </span>
                                {c4.winner ? (
                                    <>
                                        <span className="max-w-full truncate text-[11px] font-black tracking-wide uppercase sm:text-base">
                                            {c4.winner === c4.myDisc
                                                ? 'You Win!'
                                                : c4.winner === 'draw'
                                                  ? 'Draw!'
                                                  : 'You Lose!'}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={onResetC4}
                                            className="chikata-btn mt-0.5 inline-flex items-center gap-1 rounded-xl bg-[#FBE37A] px-2.5 py-1 text-[10px] font-black uppercase sm:px-3.5 sm:py-1.5 sm:text-xs"
                                        >
                                            <RotateCcw
                                                className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                                                strokeWidth={2.5}
                                            />
                                            <span>Again</span>
                                        </button>
                                    </>
                                ) : (
                                    <span
                                        className={`inline-flex max-w-full min-w-0 flex-wrap items-center justify-center gap-1 text-center leading-tight font-black tracking-wide text-[#1A1D1A] uppercase sm:gap-1.5 ${
                                            c4.turn === c4.myDisc
                                                ? 'text-[10.5px] sm:text-base'
                                                : turnTextSizeClass
                                        }`}
                                    >
                                        {c4.turn === c4.myDisc && (
                                            <span
                                                aria-hidden="true"
                                                className="h-2 w-2 shrink-0 animate-pulse rounded-full border border-[#1A1D1A] bg-[var(--chikata-primary)] sm:h-2.5 sm:w-2.5"
                                            />
                                        )}
                                        <span className="break-words">
                                            {c4.turn === c4.myDisc
                                                ? 'Your Turn'
                                                : `${partnerLabel}'s Turn`}
                                        </span>
                                    </span>
                                )}
                            </div>

                            {/* Box 2: You Score Card */}
                            <div
                                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:p-3.5 ${
                                    c4.turn === c4.myDisc && !c4.winner
                                        ? 'bg-[#FBE37A] ring-2 ring-[var(--chikata-primary)] ring-offset-1'
                                        : 'bg-[#FFFDF5]'
                                }`}
                            >
                                <span className="inline-flex max-w-full items-center gap-1 rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FBE37A] px-1.5 py-0.5 text-[9.5px] leading-tight font-black tracking-wide uppercase sm:gap-1.5 sm:px-2 sm:text-xs">
                                    <span
                                        aria-hidden="true"
                                        className={`h-2 w-2 shrink-0 rounded-full border border-[#1A1D1A] sm:h-2.5 sm:w-2.5 ${
                                            c4.myDisc === 'R'
                                                ? 'bg-[#E84C3D]'
                                                : 'bg-[#FBE37A]'
                                        }`}
                                    />
                                    <span>You</span>
                                </span>
                                <span className="text-xl leading-tight font-black text-[#1A1D1A] sm:text-4xl">
                                    {c4.myScore}
                                </span>
                                <span className="hidden text-[10px] font-bold text-[#1A1D1A]/65 uppercase sm:inline">
                                    Wins
                                </span>
                            </div>

                            {/* Box 3: Partner Score Card */}
                            <div
                                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:p-3.5 ${
                                    c4.turn !== c4.myDisc && !c4.winner
                                        ? 'bg-[#FFD6E8] ring-2 ring-[#1A1D1A] ring-offset-1'
                                        : 'bg-[#FFFDF5]'
                                }`}
                            >
                                <span
                                    className={`inline-flex max-w-full items-center justify-center gap-1 rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FFD6E8] px-1.5 py-0.5 text-center leading-tight font-black tracking-wide uppercase sm:gap-1.5 sm:px-2 ${partnerNameSizeClass}`}
                                >
                                    <span
                                        aria-hidden="true"
                                        className={`h-2 w-2 shrink-0 rounded-full border border-[#1A1D1A] sm:h-2.5 sm:w-2.5 ${
                                            c4.myDisc === 'R'
                                                ? 'bg-[#FBE37A]'
                                                : 'bg-[#E84C3D]'
                                        }`}
                                    />
                                    <span className="break-words">
                                        {partnerLabel}
                                    </span>
                                </span>
                                <span className="text-xl leading-tight font-black text-[#1A1D1A] sm:text-4xl">
                                    {c4.partnerScore}
                                </span>
                                <span className="hidden text-[10px] font-bold text-[#1A1D1A]/65 uppercase sm:inline">
                                    Wins
                                </span>
                            </div>
                        </div>
                    </div>
                )}

                {/* 8. Would You Rather (Asa Imong Pilion?) */}
                {!showMenu && activeGame === 'wyr' && (() => {
                    const q =
                        WYR_QUESTIONS[wyr.questionIndex % WYR_QUESTIONS.length];
                    const bothPicked =
                        wyr.myChoice !== null && wyr.partnerChoice !== null;
                    const sameBrain =
                        bothPicked && wyr.myChoice === wyr.partnerChoice;
                    return (
                        <div
                            className={`mx-auto flex w-full flex-col ${
                                isExpanded
                                    ? 'max-w-xl gap-2.5 sm:gap-4 md:max-w-3xl md:gap-6 lg:max-w-4xl'
                                    : 'gap-2.5'
                            }`}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-black tracking-wide text-[var(--chikata-primary)] uppercase md:text-base">
                                    Asa Imong Pilion? (Would You Rather)
                                </span>
                                <div className="flex flex-wrap shrink-0 items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={
                                            loadingKey === 'wyr-a' ||
                                            loadingKey === 'wyr-b'
                                        }
                                        onClick={() => {
                                            void translateTo('wyr-a', q.a, 'en');
                                            void translateTo('wyr-b', q.b, 'en');
                                        }}
                                        className={`chikata-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs ${
                                            flipped['wyr-a'] &&
                                            activeLang['wyr-a'] === 'en'
                                                ? 'bg-[#9BE7B8]'
                                                : 'bg-[#FBE37A]'
                                        }`}
                                    >
                                        <Languages
                                            className="h-3.5 w-3.5 shrink-0"
                                            strokeWidth={2.5}
                                        />
                                        <span>English</span>
                                    </button>
                                    <button
                                        type="button"
                                        disabled={
                                            loadingKey === 'wyr-a' ||
                                            loadingKey === 'wyr-b'
                                        }
                                        onClick={() => {
                                            void translateTo('wyr-a', q.a, 'tl');
                                            void translateTo('wyr-b', q.b, 'tl');
                                        }}
                                        className={`chikata-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs ${
                                            flipped['wyr-a'] &&
                                            activeLang['wyr-a'] === 'tl'
                                                ? 'bg-[#9BE7B8]'
                                                : 'bg-[#A8DCFF]'
                                        }`}
                                    >
                                        <Languages
                                            className="h-3.5 w-3.5 shrink-0"
                                            strokeWidth={2.5}
                                        />
                                        <span>Tagalog</span>
                                    </button>
                                    {flipped['wyr-a'] && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                resetFlip('wyr-a');
                                                resetFlip('wyr-b');
                                            }}
                                            className="chikata-btn rounded-xl bg-[#FFFDF5] px-3 py-1.5 text-[11px] font-black text-[#1A1D1A] uppercase sm:text-xs"
                                        >
                                            Original
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div
                                className={`grid grid-cols-1 sm:grid-cols-2 ${
                                    isExpanded ? 'gap-2 sm:gap-3 md:gap-6' : 'gap-2'
                                }`}
                            >
                                {(
                                    [
                                        { key: 'a', tKey: 'wyr-a', text: q.a, bg: 'bg-[#FBE37A]' },
                                        { key: 'b', tKey: 'wyr-b', text: q.b, bg: 'bg-[#FFD6E8]' },
                                    ] as const
                                ).map((opt) => {
                                    const pickedByMe = wyr.myChoice === opt.key;
                                    const pickedByPartner =
                                        bothPicked &&
                                        wyr.partnerChoice === opt.key;
                                    const isFlipped = Boolean(
                                        flipped[opt.tKey],
                                    );
                                    return (
                                        <div
                                            key={opt.key}
                                            className="chikata-flip-scene w-full"
                                        >
                                            <div
                                                className={`chikata-flip-card relative grid ${
                                                    isFlipped
                                                        ? 'is-flipped'
                                                        : ''
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    disabled={
                                                        wyr.myChoice !== null
                                                    }
                                                    onClick={() =>
                                                        onPickWyr(opt.key)
                                                    }
                                                    className={`chikata-flip-face chikata-flip-front chikata-btn chikata-paper col-start-1 row-start-1 flex flex-col items-center justify-center gap-1.5 rounded-2xl text-center leading-snug font-black text-[#1A1D1A] disabled:cursor-default sm:gap-2 ${
                                                        isExpanded
                                                            ? 'min-h-[72px] p-3 text-xs sm:min-h-[96px] sm:p-4 sm:text-base md:min-h-[180px] md:p-7 md:text-2xl'
                                                            : 'min-h-[60px] p-2.5 text-xs'
                                                    } ${
                                                        pickedByMe
                                                            ? `${opt.bg} ring-2 ring-[var(--chikata-primary)] ring-offset-1`
                                                            : wyr.myChoice !==
                                                                null
                                                              ? 'bg-[#FDF6E3] opacity-60'
                                                              : opt.bg
                                                    }`}
                                                >
                                                    <span>{opt.text}</span>
                                                    {bothPicked && (
                                                        <span className="flex flex-wrap justify-center gap-1 text-[10px] uppercase md:text-xs">
                                                            {pickedByMe && (
                                                                <span className="rounded border border-[#1A1D1A] bg-[#FFFDF5] px-1.5 py-0.5">
                                                                    You
                                                                </span>
                                                            )}
                                                            {pickedByPartner && (
                                                                <span className="rounded border border-[#1A1D1A] bg-[#9BE7B8] px-1.5 py-0.5">
                                                                    {partnerLabel}
                                                                </span>
                                                            )}
                                                        </span>
                                                    )}
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={
                                                        wyr.myChoice !== null
                                                    }
                                                    onClick={() =>
                                                        onPickWyr(opt.key)
                                                    }
                                                    className={`chikata-flip-face chikata-flip-back chikata-btn chikata-paper col-start-1 row-start-1 flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#9BE7B8] text-center leading-snug font-black text-[#1A1D1A] disabled:cursor-default sm:gap-2 ${
                                                        isExpanded
                                                            ? 'min-h-[72px] p-3 text-xs sm:min-h-[96px] sm:p-4 sm:text-base md:min-h-[180px] md:p-7 md:text-2xl'
                                                            : 'min-h-[60px] p-2.5 text-xs'
                                                    } ${
                                                        pickedByMe
                                                            ? 'ring-2 ring-[var(--chikata-primary)] ring-offset-1'
                                                            : wyr.myChoice !==
                                                                null
                                                              ? 'opacity-65'
                                                              : ''
                                                    }`}
                                                >
                                                    <span className="rounded border border-[#1A1D1A] bg-[#FFFDF5] px-1.5 py-0.5 text-[9px] font-black uppercase">
                                                        {activeLang[
                                                            opt.tKey
                                                        ] === 'tl'
                                                            ? 'Tagalog'
                                                            : 'English'}
                                                    </span>
                                                    <span>
                                                        {translations[
                                                            opt.tKey
                                                        ] ?? opt.text}
                                                    </span>
                                                    {bothPicked && (
                                                        <span className="flex flex-wrap justify-center gap-1 text-[10px] uppercase md:text-xs">
                                                            {pickedByMe && (
                                                                <span className="rounded border border-[#1A1D1A] bg-[#FFFDF5] px-1.5 py-0.5">
                                                                    You
                                                                </span>
                                                            )}
                                                            {pickedByPartner && (
                                                                <span className="rounded border border-[#1A1D1A] bg-[#FBE37A] px-1.5 py-0.5">
                                                                    {partnerLabel}
                                                                </span>
                                                            )}
                                                        </span>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                {bothPicked ? (
                                    <span
                                        className={`rounded-xl border-2 border-[#1A1D1A] px-3 py-1 text-xs font-black uppercase shadow-[2px_2px_0_#1A1D1A] md:px-4 md:py-2 md:text-sm ${
                                            sameBrain
                                                ? 'bg-[#9BE7B8]'
                                                : 'bg-[#A8DCFF]'
                                        }`}
                                    >
                                        {sameBrain ? 'Same Brain!' : 'Opposites!'}
                                    </span>
                                ) : (
                                    <span className="text-xs font-extrabold text-[#1A1D1A]/75 md:text-sm">
                                        {wyr.myChoice
                                            ? `Waiting for ${partnerLabel}...`
                                            : 'Vote your choice!'}
                                    </span>
                                )}
                                <button
                                    type="button"
                                    disabled={!bothPicked}
                                    onClick={onNextWyr}
                                    title={
                                        bothPicked
                                            ? 'Next Would You Rather question'
                                            : 'Both players must choose first'
                                    }
                                    className="chikata-btn rounded-xl bg-[#9BE7B8] px-3.5 py-1.5 text-xs font-black uppercase disabled:cursor-not-allowed disabled:opacity-45 md:px-5 md:py-2.5 md:text-sm"
                                >
                                    Next →
                                </button>
                            </div>
                        </div>
                    );
                })()}

                {/* 9. Memory Flip (Full-Height 4x4 Board Left + 3-Box Status/Score HUD Right) */}
                {!showMenu && activeGame === 'mem' && (
                    <div className="flex h-full min-h-0 w-full flex-col gap-2.5 sm:flex-row sm:items-stretch sm:gap-3.5">
                        {/* Left Stage: Fluid Full-Width & Full-Height 4x4 Memory Grid */}
                        <div className="flex min-h-0 min-w-0 grow items-stretch justify-center">
                            <div className="chikata-dots grid h-full w-full grid-cols-4 grid-rows-4 gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[var(--chikata-primary)] p-2 shadow-[4px_4px_0_#1A1D1A] sm:gap-2.5 sm:p-3">
                                {mem.cards.map((symId, idx) => {
                                    const isMatched = mem.matched.includes(idx);
                                    const isFlipped =
                                        isMatched || mem.flipped.includes(idx);
                                    const sym =
                                        MEMORY_SYMBOLS[
                                            symId % MEMORY_SYMBOLS.length
                                        ];
                                    const canFlip =
                                        mem.myTurn &&
                                        !isFlipped &&
                                        mem.flipped.length < 2 &&
                                        mem.winner === null;
                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            disabled={!canFlip}
                                            aria-label={
                                                isFlipped
                                                    ? `Card ${idx + 1} revealed`
                                                    : `Flip card ${idx + 1}`
                                            }
                                            onClick={() => onFlipMemory(idx)}
                                            className={`flex h-full w-full items-center justify-center rounded-xl border-2 border-[#1A1D1A] text-2xl font-black shadow-[2px_2px_0_#1A1D1A] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBE37A] sm:text-3xl md:text-4xl lg:text-5xl ${
                                                isMatched
                                                    ? `${sym.bg} opacity-75`
                                                    : isFlipped
                                                      ? sym.bg
                                                      : canFlip
                                                        ? 'cursor-pointer bg-[#FFFDF5] hover:bg-[#FBE37A]'
                                                        : 'bg-[#FDF6E3]/90'
                                            }`}
                                        >
                                            {isFlipped ? sym.glyph : '?'}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Right Column: 3-Box Stacked HUD (Turn / Match Status + You Score + Stranger Score) */}
                        <div className="grid shrink-0 grid-cols-3 gap-2 sm:w-44 sm:grid-cols-1 sm:grid-rows-3 sm:gap-3 md:w-52">
                            {/* Box 1 (M): Accessible Turn / Winner Status */}
                            <div
                                role="status"
                                aria-live="polite"
                                className={`flex min-w-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:gap-1.5 sm:p-3.5 ${
                                    mem.winner
                                        ? mem.winner === 'self'
                                            ? 'bg-[#9BE7B8]'
                                            : mem.winner === 'draw'
                                              ? 'bg-[#FBE37A]'
                                              : 'bg-[#FFD6E8]'
                                        : mem.myTurn
                                          ? 'bg-[#9BE7B8]'
                                          : 'bg-[#FDF6E3]'
                                }`}
                            >
                                <span className="max-w-full truncate text-[9px] font-extrabold tracking-wider text-[#1A1D1A]/70 uppercase sm:text-[10px]">
                                    {mem.winner ? 'Match Over' : 'Turn Status'}
                                </span>
                                {mem.winner ? (
                                    <>
                                        <span className="max-w-full truncate text-[11px] font-black tracking-wide uppercase sm:text-base">
                                            {mem.winner === 'self'
                                                ? 'You Win!'
                                                : mem.winner === 'draw'
                                                  ? 'Draw!'
                                                  : 'You Lose!'}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={onResetMemory}
                                            className="chikata-btn mt-0.5 inline-flex items-center gap-1 rounded-xl bg-[#FBE37A] px-2.5 py-1 text-[10px] font-black uppercase sm:px-3.5 sm:py-1.5 sm:text-xs"
                                        >
                                            <RotateCcw
                                                className="h-3 w-3 sm:h-3.5 sm:w-3.5"
                                                strokeWidth={2.5}
                                            />
                                            <span>Again</span>
                                        </button>
                                    </>
                                ) : (
                                    <span
                                        className={`inline-flex max-w-full min-w-0 flex-wrap items-center justify-center gap-1 text-center leading-tight font-black tracking-wide text-[#1A1D1A] uppercase sm:gap-1.5 ${
                                            mem.myTurn
                                                ? 'text-[10.5px] sm:text-base'
                                                : turnTextSizeClass
                                        }`}
                                    >
                                        {mem.myTurn && (
                                            <span
                                                aria-hidden="true"
                                                className="h-2 w-2 shrink-0 animate-pulse rounded-full border border-[#1A1D1A] bg-[var(--chikata-primary)] sm:h-2.5 sm:w-2.5"
                                            />
                                        )}
                                        <span className="break-words">
                                            {mem.myTurn
                                                ? 'Your Turn'
                                                : `${partnerLabel}'s Turn`}
                                        </span>
                                    </span>
                                )}
                            </div>

                            {/* Box 2 (U): You Score Card */}
                            <div
                                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:p-3.5 ${
                                    mem.myTurn && !mem.winner
                                        ? 'bg-[#FBE37A] ring-2 ring-[var(--chikata-primary)] ring-offset-1'
                                        : 'bg-[#FFFDF5]'
                                }`}
                            >
                                <span className="max-w-full rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FBE37A] px-1.5 py-0.5 text-[9.5px] leading-tight font-black tracking-wide uppercase sm:px-2 sm:text-xs">
                                    You
                                </span>
                                <span className="text-xl leading-tight font-black text-[#1A1D1A] sm:text-4xl">
                                    {mem.myScore}
                                </span>
                                <span className="hidden text-[10px] font-bold text-[#1A1D1A]/65 uppercase sm:inline">
                                    Pairs Matched
                                </span>
                            </div>

                            {/* Box 3 (S): Stranger / Partner Score Card */}
                            <div
                                className={`flex min-w-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] p-2 text-center shadow-[3px_3px_0_#1A1D1A] sm:p-3.5 ${
                                    !mem.myTurn && !mem.winner
                                        ? 'bg-[#FFD6E8] ring-2 ring-[#1A1D1A] ring-offset-1'
                                        : 'bg-[#FFFDF5]'
                                }`}
                            >
                                <span
                                    className={`max-w-full rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FFD6E8] px-1.5 py-0.5 text-center leading-tight font-black tracking-wide break-words uppercase sm:px-2 ${partnerNameSizeClass}`}
                                >
                                    {partnerLabel}
                                </span>
                                <span className="text-xl leading-tight font-black text-[#1A1D1A] sm:text-4xl">
                                    {mem.partnerScore}
                                </span>
                                <span className="hidden text-[10px] font-bold text-[#1A1D1A]/65 uppercase sm:inline">
                                    Pairs Matched
                                </span>
                            </div>
                        </div>
                    </div>
                )}
                </div>
            </div>
        </div>
    );
});

export default GameHub;
