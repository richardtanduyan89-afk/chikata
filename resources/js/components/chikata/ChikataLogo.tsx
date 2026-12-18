const LOGO_LETTERS: { char: string; bg: string }[] = [
    { char: 'C', bg: 'bg-[#FBE37A]' },
    { char: 'H', bg: 'bg-[#9BE7B8]' },
    { char: 'I', bg: 'bg-[#FFD6E8]' },
    { char: 'K', bg: 'bg-[#A8DCFF]' },
    { char: 'A', bg: 'bg-[#FFFDF5]' },
    { char: 'T', bg: 'bg-[#FBE37A]' },
    { char: 'A', bg: 'bg-[#9BE7B8]' },
];

export default function ChikataLogo() {
    return (
        <div
            className="chikata-panel-in relative z-10 flex flex-col items-center gap-2 select-none"
            aria-label="CHIKATA"
        >
            <div className="chikata-paper relative inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-3 py-2 shadow-[5px_5px_0_#1A1D1A] sm:gap-2 sm:rounded-3xl sm:px-4 sm:py-2.5">
                {/* Cartoon Video-Bubble Emblem */}
                <div className="chikata-paper relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#1A1D1A] bg-[#E84C3D] shadow-[2px_2px_0_#1A1D1A] sm:h-11 sm:w-11">
                    <svg
                        viewBox="0 0 32 32"
                        fill="none"
                        className="h-6 w-6 sm:h-7 sm:w-7"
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

                {/* Chunky Straight Cartoon Paper Letter Tiles (zero slopes) */}
                <div className="flex items-center gap-1 sm:gap-1.5">
                    {LOGO_LETTERS.map((item, idx) => (
                        <span
                            key={`${item.char}-${idx}`}
                            className={`chikata-paper relative flex h-9 w-8 items-center justify-center rounded-xl border-2 border-[#1A1D1A] text-lg font-black text-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A] sm:h-11 sm:w-10 sm:text-2xl ${item.bg}`}
                        >
                            {item.char}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
}
