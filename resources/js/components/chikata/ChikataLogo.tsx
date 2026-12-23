import { useState } from 'react';

interface LogoTile {
    char: string;
    bg: string;
}

const DEFAULT_TILES: LogoTile[] = [
    { char: 'C', bg: 'bg-[#FBE37A]' },
    { char: 'H', bg: 'bg-[#9BE7B8]' },
    { char: 'I', bg: 'bg-[#FFD6E8]' },
    { char: 'K', bg: 'bg-[#A8DCFF]' },
    { char: 'A', bg: 'bg-[#FFFDF5]' },
    { char: 'T', bg: 'bg-[#FBE37A]' },
    { char: 'A', bg: 'bg-[#9BE7B8]' },
];

const HELLO_TILES: LogoTile[] = [
    { char: 'H', bg: 'bg-[#9BE7B8]' },
    { char: 'E', bg: 'bg-[#FBE37A]' },
    { char: 'L', bg: 'bg-[#FFD6E8]' },
    { char: 'L', bg: 'bg-[#A8DCFF]' },
    { char: 'O', bg: 'bg-[#FBE37A]' },
    { char: 'O', bg: 'bg-[#9BE7B8]' },
    { char: 'O', bg: 'bg-[#FFD6E8]' },
];

interface ChikataLogoProps {
    /** Controlled override to show "HELLOOO" (used by the intro splash loader). */
    showHello?: boolean;
    /** Enable interactive hover/tap morph on the landing page. */
    interactive?: boolean;
    /** Show the festive Santa hat on the camera tile (Pasko theme). */
    showSantaHat?: boolean;
}

export default function ChikataLogo({
    showHello,
    interactive = true,
    showSantaHat = true,
}: ChikataLogoProps) {
    const [hovered, setHovered] = useState(false);

    const isHello = showHello ?? hovered;
    const tiles = isHello ? HELLO_TILES : DEFAULT_TILES;

    return (
        <div
            className="chikata-panel-in relative z-10 flex flex-col items-center gap-2 select-none"
            aria-label={isHello ? 'HELLOOO' : 'CHIKATA'}
            onMouseEnter={interactive ? () => setHovered(true) : undefined}
            onMouseLeave={interactive ? () => setHovered(false) : undefined}
            onClick={
                interactive
                    ? () => setHovered((prev) => !prev)
                    : undefined
            }
        >
            <div
                className={`chikata-paper relative inline-flex max-w-full items-center gap-1 rounded-2xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-2.5 py-1.5 shadow-[4px_4px_0_#1A1D1A] transition-shadow duration-200 sm:gap-2 sm:rounded-3xl sm:px-4 sm:py-2.5 sm:shadow-[5px_5px_0_#1A1D1A] ${
                    interactive ? 'cursor-pointer' : ''
                }`}
            >
                {/* Cartoon Video-Bubble Emblem with Festive Santa Hat */}
                <div
                    className={`chikata-paper relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A] transition-colors duration-300 sm:h-11 sm:w-11 sm:rounded-xl ${
                        isHello ? 'bg-[#9BE7B8]' : 'bg-[#E84C3D]'
                    }`}
                >
                    {/* Cute Cartoon Santa Hat (Pasko theme only) */}
                    {showSantaHat && (
                        <svg
                            viewBox="0 0 42 30"
                            fill="none"
                            aria-hidden="true"
                            className="pointer-events-none absolute -top-4 -left-2 h-6 w-8 sm:-top-5.5 sm:-left-3 sm:h-8 sm:w-10"
                        >
                            <path
                                d="M6 21C8 10 18 4 29 7C33 8 36 11 36 15C33 13 29 13 26 15C24 17 24 19 25 21H6Z"
                                fill="#E84C3D"
                                stroke="#1A1D1A"
                                strokeWidth="2.4"
                                strokeLinejoin="round"
                            />
                            <rect
                                x="3"
                                y="19"
                                width="25"
                                height="7.5"
                                rx="3.75"
                                fill="#FFFDF5"
                                stroke="#1A1D1A"
                                strokeWidth="2.2"
                            />
                            <circle
                                cx="36"
                                cy="15"
                                r="4"
                                fill="#FFFDF5"
                                stroke="#1A1D1A"
                                strokeWidth="2.2"
                            />
                        </svg>
                    )}

                    <svg
                        viewBox="0 0 32 32"
                        fill="none"
                        className="h-5 w-5 sm:h-7 sm:w-7"
                        aria-hidden="true"
                    >
                        <rect
                            x="4"
                            y="9"
                            width="16"
                            height="14"
                            rx="4"
                            fill="#FFFDF5"
                            stroke="#1A1D1A"
                            strokeWidth="2.4"
                        />
                        <path
                            d="M20 13.5L27.5 9.5V22.5L20 18.5V13.5Z"
                            fill="#FBE37A"
                            stroke="#1A1D1A"
                            strokeWidth="2.4"
                            strokeLinejoin="round"
                        />
                        <circle cx="9.5" cy="16" r="2.2" fill="#0F7A4D" />
                    </svg>
                </div>

                {/* Chunky Straight Cartoon Paper Letter Tiles (zero slopes, smooth bounce rearrange) */}
                <div className="flex items-center gap-0.5 sm:gap-1.5">
                    {tiles.map((item, idx) => (
                        <span
                            key={idx}
                            style={{
                                transitionDelay: `${idx * 35}ms`,
                            }}
                            className={`chikata-paper relative flex h-8 w-7 items-center justify-center rounded-lg border-2 border-[#1A1D1A] text-base font-black text-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A] transition-all duration-300 sm:h-11 sm:w-10 sm:rounded-xl sm:text-2xl ${
                                item.bg
                            } ${isHello ? '-translate-y-1' : 'translate-y-0'}`}
                        >
                            {item.char}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
}
