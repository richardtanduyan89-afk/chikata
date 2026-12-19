import { memo } from 'react';

const BULB_COLORS = ['#E84C3D', '#FBE37A', '#9BE7B8', '#A8DCFF', '#FFD6E8'];

/**
 * Festive twinkling cartoon Christmas string lights along the top border.
 */
export const ChristmasLights = memo(function ChristmasLights() {
    const bulbCount = 16;

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-20 overflow-hidden"
        >
            <svg
                viewBox="0 0 1200 44"
                preserveAspectRatio="none"
                className="h-7 w-full sm:h-9"
                fill="none"
            >
                {/* Gently scalloped dark green/ink string wire */}
                <path
                    d="M0 4 Q 37.5 18 75 4 T 150 4 T 225 4 T 300 4 T 375 4 T 450 4 T 525 4 T 600 4 T 675 4 T 750 4 T 825 4 T 900 4 T 975 4 T 1050 4 T 1125 4 T 1200 4"
                    stroke="#1A1D1A"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                />

                {Array.from({ length: bulbCount }).map((_, idx) => {
                    const cx = 37.5 + idx * 75;
                    const color = BULB_COLORS[idx % BULB_COLORS.length];
                    const cls =
                        idx % 2 === 0 ? 'chikata-bulb-a' : 'chikata-bulb-b';

                    return (
                        <g key={idx}>
                            {/* Bulb socket */}
                            <rect
                                x={cx - 4}
                                y="10"
                                width="8"
                                height="6"
                                rx="2"
                                fill="#1A1D1A"
                            />
                            {/* Twinkling cartoon bulb */}
                            <ellipse
                                cx={cx}
                                cy="24"
                                rx="7"
                                ry="10"
                                fill={color}
                                stroke="#1A1D1A"
                                strokeWidth="2.2"
                                style={{ color }}
                                className={cls}
                            />
                            {/* Cute specular shine dot */}
                            <circle
                                cx={cx - 2.3}
                                cy="21"
                                r="1.8"
                                fill="#FFFDF5"
                                opacity="0.85"
                            />
                        </g>
                    );
                })}
            </svg>
        </div>
    );
});

/**
 * Cute cartoon Olaf-style snowman buddy peeking from the bottom-right corner.
 */
export const SnowmanBuddy = memo(function SnowmanBuddy({
    compact = false,
}: {
    compact?: boolean;
}) {
    return (
        <div
            aria-hidden="true"
            className={`chikata-snowman-bob pointer-events-none fixed z-10 select-none ${
                compact
                    ? 'right-2 bottom-2 hidden md:block'
                    : 'right-2 bottom-3 sm:right-6 sm:bottom-5'
            }`}
        >
            <svg
                viewBox="0 0 130 155"
                fill="none"
                className={
                    compact
                        ? 'h-24 w-20 opacity-90'
                        : 'h-28 w-24 sm:h-36 sm:w-32'
                }
            >
                {/* Ground snow shadow */}
                <ellipse
                    cx="65"
                    cy="144"
                    rx="36"
                    ry="7"
                    fill="#1A1D1A"
                    opacity="0.22"
                />

                {/* Twig hair on top (Olaf-style) */}
                <path
                    d="M65 24V11M65 16L58 10M65 15L73 9"
                    stroke="#6B4226"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                />

                {/* Waving stick arms */}
                <path
                    d="M36 92L14 76M22 82L16 70M14 76L8 79"
                    stroke="#6B4226"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                />
                <path
                    d="M94 92L116 74M108 81L114 68M116 74L122 77"
                    stroke="#6B4226"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                />

                {/* Bottom snowball */}
                <ellipse
                    cx="65"
                    cy="122"
                    rx="30"
                    ry="24"
                    fill="#FFFDF5"
                    stroke="#1A1D1A"
                    strokeWidth="3"
                />

                {/* Middle snowball */}
                <ellipse
                    cx="65"
                    cy="89"
                    rx="23"
                    ry="19"
                    fill="#FFFDF5"
                    stroke="#1A1D1A"
                    strokeWidth="3"
                />

                {/* Coal buttons */}
                <circle cx="65" cy="86" r="3.4" fill="#1A1D1A" />
                <circle cx="65" cy="99" r="3.4" fill="#1A1D1A" />
                <circle cx="65" cy="120" r="3.8" fill="#1A1D1A" />

                {/* Cozy red & gold Christmas scarf */}
                <rect
                    x="44"
                    y="66"
                    width="42"
                    height="11"
                    rx="5.5"
                    fill="#E84C3D"
                    stroke="#1A1D1A"
                    strokeWidth="2.6"
                />
                <path
                    d="M76 74L84 93L72 95L67 76Z"
                    fill="#E84C3D"
                    stroke="#1A1D1A"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                />
                <path
                    d="M52 71.5H78"
                    stroke="#FBE37A"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeDasharray="6 6"
                />

                {/* Head snowball */}
                <ellipse
                    cx="65"
                    cy="47"
                    rx="21"
                    ry="22"
                    fill="#FFFDF5"
                    stroke="#1A1D1A"
                    strokeWidth="3"
                />

                {/* Rosy cartoon cheeks */}
                <circle cx="51" cy="51" r="4" fill="#FFD6E8" />
                <circle cx="79" cy="51" r="4" fill="#FFD6E8" />

                {/* Cheerful eyes */}
                <circle cx="57" cy="42" r="3.2" fill="#1A1D1A" />
                <circle cx="73" cy="42" r="3.2" fill="#1A1D1A" />
                <circle cx="56" cy="40.8" r="1.1" fill="#FFFDF5" />
                <circle cx="72" cy="40.8" r="1.1" fill="#FFFDF5" />

                {/* Carrot nose */}
                <path
                    d="M65 46L84 50L65 53Z"
                    fill="#FF8A3D"
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                />

                {/* Big goofy Olaf-style happy smile + cute buck tooth */}
                <path
                    d="M54 57C58 63 72 63 76 57"
                    stroke="#1A1D1A"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                />
                <rect
                    x="62"
                    y="59.5"
                    width="6"
                    height="4.5"
                    rx="1"
                    fill="#FFFDF5"
                    stroke="#1A1D1A"
                    strokeWidth="1.6"
                />
            </svg>
        </div>
    );
});
