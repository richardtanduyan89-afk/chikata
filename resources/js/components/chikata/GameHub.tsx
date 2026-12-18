import { Flame, Grid3X3, Hand, RotateCcw, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
    GameType,
    RpsChoice,
    RpsState,
    TodState,
    TttState,
} from '@/hooks/use-chikata-webrtc';

interface GameHubProps {
    activeGame: GameType;
    rps: RpsState;
    ttt: TttState;
    tod: TodState;
    partnerNickname: string | null;
    onSelectGame: (game: GameType) => void;
    onPickRps: (choice: RpsChoice) => void;
    onNextRpsRound: () => void;
    onPlayTtt: (cellIdx: number) => void;
    onResetTtt: () => void;
    onDrawTod: (mode: 'truth' | 'dare', prompt: string) => void;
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
    rps,
    ttt,
    tod,
    partnerNickname,
    onSelectGame,
    onPickRps,
    onNextRpsRound,
    onPlayTtt,
    onResetTtt,
    onDrawTod,
    onClose,
}: GameHubProps) {
    const recentTodRef = useRef<string[]>([]);
    const todClicksRef = useRef<number[]>([]);
    const [todCooldown, setTodCooldown] = useState(0);
    const partnerLabel = partnerNickname ?? 'Stranger';

    useEffect(() => {
        if (todCooldown <= 0) {
            return;
        }

        const timer = window.setInterval(() => {
            setTodCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [todCooldown]);

    const handleDrawTod = (mode: 'truth' | 'dare') => {
        if (todCooldown > 0) {
            return;
        }

        const now = Date.now();
        const recentClicks = todClicksRef.current.filter(
            (ts) => now - ts < 3000,
        );
        recentClicks.push(now);
        todClicksRef.current = recentClicks;

        // 1-2 clicks are instant; reaching 3 rapid clicks triggers a 10-second cooldown
        if (recentClicks.length >= 3) {
            todClicksRef.current = [];
            setTodCooldown(10);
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
        <div className="chikata-paper chikata-panel relative mx-auto w-full max-w-md rounded-2xl bg-[#FFFDF5] px-3 py-2.5 text-[#1A1D1A] sm:px-4 sm:py-3">
            {/* Game Switcher Tabs + Close */}
            <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => onSelectGame('rps')}
                        className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#1A1D1A] px-2 py-1 text-[10px] font-black uppercase transition sm:text-[11px] ${
                            activeGame === 'rps'
                                ? 'bg-[#FBE37A] shadow-[2px_2px_0_#1A1D1A]'
                                : 'bg-[#FDF6E3] opacity-75 hover:opacity-100'
                        }`}
                    >
                        <Hand className="h-3 w-3" strokeWidth={2.5} />
                        Bato-Pik
                    </button>

                    <button
                        type="button"
                        onClick={() => onSelectGame('ttt')}
                        className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#1A1D1A] px-2 py-1 text-[10px] font-black uppercase transition sm:text-[11px] ${
                            activeGame === 'ttt'
                                ? 'bg-[#9BE7B8] shadow-[2px_2px_0_#1A1D1A]'
                                : 'bg-[#FDF6E3] opacity-75 hover:opacity-100'
                        }`}
                    >
                        <Grid3X3 className="h-3 w-3" strokeWidth={2.5} />
                        Tic-Tac-Toe
                    </button>

                    <button
                        type="button"
                        onClick={() => onSelectGame('tod')}
                        className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#1A1D1A] px-2 py-1 text-[10px] font-black uppercase transition sm:text-[11px] ${
                            activeGame === 'tod'
                                ? 'bg-[#FFD6E8] shadow-[2px_2px_0_#1A1D1A]'
                                : 'bg-[#FDF6E3] opacity-75 hover:opacity-100'
                        }`}
                    >
                        <Flame className="h-3 w-3" strokeWidth={2.5} />
                        Truth/Dare
                    </button>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close games"
                    className="shrink-0 rounded-lg border-2 border-[#1A1D1A] bg-[#FFD6E8] p-1 text-[#1A1D1A] hover:brightness-95"
                >
                    <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                </button>
            </div>

            {/* 1. Bato-Bato-Pik */}
            {activeGame === 'rps' && (
                <div className="flex flex-col gap-3">
                    {/* Clean Scoreboard Bar */}
                    <div className="flex items-center justify-between rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3 py-1.5 text-xs font-black">
                        <span>You: {rps.myScore}</span>
                        <span className="text-[11px] font-bold text-[#1A1D1A]/60 uppercase">
                            Round {rps.round}
                        </span>
                        <span className="max-w-28 truncate">
                            {partnerLabel}: {rps.partnerScore}
                        </span>
                    </div>

                    {bothRpsPicked && rpsOutcome ? (
                        <div className="flex flex-col gap-2.5">
                            <div className="grid grid-cols-3 items-center gap-2">
                                <div className="flex flex-col items-center gap-1 rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] py-2">
                                    <HandIcon
                                        choice={rps.myChoice!}
                                        className="h-7 w-7"
                                    />
                                    <span className="text-[11px] font-black uppercase">
                                        {rps.myChoice}
                                    </span>
                                    <span className="text-[10px] font-bold text-[#1A1D1A]/60">
                                        You
                                    </span>
                                </div>

                                <div className="flex flex-col items-center gap-1 text-center">
                                    <span
                                        className={`rounded-lg border-2 border-[#1A1D1A] px-2.5 py-1 text-xs font-black uppercase shadow-[2px_2px_0_#1A1D1A] ${rpsOutcome.bg}`}
                                    >
                                        {rpsOutcome.text}
                                    </span>
                                </div>

                                <div className="flex flex-col items-center gap-1 rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] py-2">
                                    <HandIcon
                                        choice={rps.partnerChoice!}
                                        className="h-7 w-7"
                                    />
                                    <span className="text-[11px] font-black uppercase">
                                        {rps.partnerChoice}
                                    </span>
                                    <span className="max-w-20 truncate text-[10px] font-bold text-[#1A1D1A]/60">
                                        {partnerLabel}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={onNextRpsRound}
                                className="chikata-btn inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#9BE7B8] py-2 text-xs font-black uppercase"
                            >
                                <RotateCcw
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2.5}
                                />
                                Play Again
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-3 gap-2">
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
                                            className={`chikata-btn flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-black uppercase disabled:cursor-default ${
                                                selected
                                                    ? `${item.bg} ring-2 ring-[#0F7A4D] ring-offset-1`
                                                    : rps.myChoice !== null
                                                      ? 'bg-[#FDF6E3] opacity-40'
                                                      : item.bg
                                            }`}
                                        >
                                            <HandIcon
                                                choice={item.value}
                                                className="h-7 w-7"
                                            />
                                            <span>{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="text-center text-xs font-bold text-[#1A1D1A]/75">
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
                <div className="flex items-center justify-between gap-4">
                    <div className="grid w-36 shrink-0 grid-cols-3 gap-1.5">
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
                                    className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#1A1D1A] text-lg font-black shadow-[2px_2px_0_#1A1D1A] transition ${
                                        cell === 'X'
                                            ? 'bg-[#FFD6E8] text-[#E84C3D]'
                                            : cell === 'O'
                                              ? 'bg-[#9BE7B8] text-[#0F7A4D]'
                                              : canClick
                                                ? 'bg-[#FDF6E3] hover:bg-[#FBE37A]'
                                                : 'bg-[#FDF6E3] opacity-75'
                                    }`}
                                >
                                    {cell ?? ''}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex grow flex-col items-start gap-2">
                        <span className="rounded-md border border-[#1A1D1A] bg-[#FDF6E3] px-2 py-0.5 text-[11px] font-extrabold">
                            You ({ttt.myMark}) {ttt.myScore} – {ttt.partnerScore}{' '}
                            {partnerLabel}
                        </span>

                        {ttt.winner ? (
                            <>
                                <span
                                    className={`rounded-lg border-2 border-[#1A1D1A] px-2.5 py-1 text-xs font-black uppercase shadow-[2px_2px_0_#1A1D1A] ${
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
                                    className="chikata-btn inline-flex items-center gap-1 rounded-xl bg-[#FBE37A] px-3 py-1.5 text-xs font-black uppercase"
                                >
                                    <RotateCcw
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2.5}
                                    />
                                    Again
                                </button>
                            </>
                        ) : (
                            <p className="text-xs font-extrabold text-[#1A1D1A]">
                                {ttt.turn === ttt.myMark
                                    ? `Your turn (${ttt.myMark})`
                                    : `${partnerLabel}'s turn...`}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* 3. Pinoy Truth or Dare */}
            {activeGame === 'tod' && (
                <div className="flex flex-col gap-2.5">
                    {tod.prompt ? (
                        <div
                            className={`rounded-xl border-2 border-[#1A1D1A] p-3 shadow-[2px_2px_0_#1A1D1A] ${
                                tod.mode === 'truth'
                                    ? 'bg-[#A8DCFF]'
                                    : 'bg-[#FFD6E8]'
                            }`}
                        >
                            <div className="mb-1 flex items-center justify-between text-[10px] font-black uppercase">
                                <span>{tod.mode}</span>
                                <span>
                                    {tod.pickedBy === 'self'
                                        ? 'You picked'
                                        : `${partnerLabel} picked`}
                                </span>
                            </div>
                            <p className="text-sm font-extrabold text-[#1A1D1A]">
                                {tod.prompt}
                            </p>
                        </div>
                    ) : (
                        <p className="py-1 text-center text-xs font-bold text-[#1A1D1A]/75">
                            Pick Truth or Dare—lalabas sa screen ninyo duha!
                        </p>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                        <button
                            type="button"
                            disabled={todCooldown > 0}
                            onClick={() => handleDrawTod('truth')}
                            className="chikata-btn inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#A8DCFF] py-2.5 text-xs font-black text-[#1A1D1A] uppercase disabled:cursor-not-allowed disabled:opacity-55"
                        >
                            <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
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
                            className="chikata-btn inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FFD6E8] py-2.5 text-xs font-black text-[#1A1D1A] uppercase disabled:cursor-not-allowed disabled:opacity-55"
                        >
                            <Flame className="h-3.5 w-3.5" strokeWidth={2.5} />
                            <span>
                                {todCooldown > 0
                                    ? `Dare (${todCooldown}s)`
                                    : 'Dare'}
                            </span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
