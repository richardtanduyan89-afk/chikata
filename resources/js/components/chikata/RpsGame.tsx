import { RotateCcw, X } from 'lucide-react';
import type { RpsChoice, RpsState } from '@/hooks/use-chikata-webrtc';

interface RpsGameProps {
    rps: RpsState;
    partnerNickname: string | null;
    onPick: (choice: RpsChoice) => void;
    onNextRound: () => void;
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

const CHOICES: {
    value: RpsChoice;
    label: string;
    bg: string;
}[] = [
    { value: 'rock', label: 'Rock', bg: 'bg-[#FBE37A]' },
    { value: 'paper', label: 'Paper', bg: 'bg-[#A8DCFF]' },
    { value: 'scissors', label: 'Scissors', bg: 'bg-[#FFD6E8]' },
];

function getOutcome(mine: RpsChoice, theirs: RpsChoice) {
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

export default function RpsGame({
    rps,
    partnerNickname,
    onPick,
    onNextRound,
    onClose,
}: RpsGameProps) {
    const bothPicked = rps.myChoice !== null && rps.partnerChoice !== null;
    const outcome = bothPicked
        ? getOutcome(rps.myChoice!, rps.partnerChoice!)
        : null;

    return (
        <div className="chikata-paper chikata-panel relative mx-auto w-full max-w-md rounded-2xl bg-[#FFFDF5] px-3 py-2.5 text-[#1A1D1A] sm:px-4 sm:py-3">
            {/* Header + Scoreboard */}
            <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#FBE37A] px-2 py-0.5 text-[10px] font-black tracking-wide uppercase sm:text-[11px]">
                        Bato-Bato-Pik
                    </span>
                    <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#FDF6E3] px-2 py-0.5 text-[10px] font-extrabold sm:text-[11px]">
                        You {rps.myScore} – {rps.partnerScore}{' '}
                        {partnerNickname ?? 'Stranger'}
                    </span>
                </div>

                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close game"
                    className="rounded-lg border-2 border-[#1A1D1A] bg-[#FFD6E8] p-1 text-[#1A1D1A] hover:brightness-95"
                >
                    <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                </button>
            </div>

            {/* Round Result Reveal */}
            {bothPicked && outcome ? (
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="flex flex-col items-center gap-1 rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3 py-2">
                            <HandIcon choice={rps.myChoice!} />
                            <span className="text-[10px] font-black uppercase">
                                You
                            </span>
                        </div>

                        <span className="text-xs font-black text-[#1A1D1A]/60">
                            VS
                        </span>

                        <div className="flex flex-col items-center gap-1 rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3 py-2">
                            <HandIcon choice={rps.partnerChoice!} />
                            <span className="text-[10px] font-black uppercase">
                                {partnerNickname ?? 'Stranger'}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                        <span
                            className={`rounded-lg border-2 border-[#1A1D1A] px-2.5 py-1 text-xs font-black uppercase shadow-[2px_2px_0_#1A1D1A] ${outcome.bg}`}
                        >
                            {outcome.text}
                        </span>
                        <button
                            type="button"
                            onClick={onNextRound}
                            className="chikata-btn inline-flex items-center gap-1.5 rounded-xl bg-[#9BE7B8] px-3 py-1.5 text-xs font-black uppercase"
                        >
                            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.5} />
                            Again
                        </button>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col gap-2.5">
                    {/* 3 Hand Picker Buttons */}
                    <div className="grid grid-cols-3 gap-2.5">
                        {CHOICES.map((item) => {
                            const selected = rps.myChoice === item.value;
                            return (
                                <button
                                    key={item.value}
                                    type="button"
                                    disabled={rps.myChoice !== null}
                                    onClick={() => onPick(item.value)}
                                    className={`chikata-btn flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-black uppercase disabled:cursor-default ${
                                        selected
                                            ? `${item.bg} ring-2 ring-[#0F7A4D] ring-offset-1`
                                            : rps.myChoice !== null
                                              ? 'bg-[#FDF6E3] opacity-45'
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

                    {/* Minimal Status Line */}
                    <p className="text-center text-xs font-bold text-[#1A1D1A]/75">
                        {rps.myChoice
                            ? `Waiting for ${partnerNickname ?? 'stranger'}...`
                            : rps.partnerChoice
                              ? `${partnerNickname ?? 'Stranger'} picked! Your turn.`
                              : 'Pick your hand!'}
                    </p>
                </div>
            )}
        </div>
    );
}
