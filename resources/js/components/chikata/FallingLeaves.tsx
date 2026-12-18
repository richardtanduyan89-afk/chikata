import { memo } from 'react';

type FallingItemKind = 'leaf' | 'sprout' | 'slipper' | 'can' | 'paper' | 'peel';

interface FallingItemSpec {
    id: number;
    left: string;
    size: number;
    fallDuration: number;
    swayDuration: number;
    delay: number;
    color: string;
    accent?: string;
    kind: FallingItemKind;
}

const FALLING_ITEMS: FallingItemSpec[] = [
    { id: 1, left: '4%', size: 34, fallDuration: 13.5, swayDuration: 3.6, delay: -2, color: '#9BE7B8', kind: 'leaf' },
    { id: 2, left: '12%', size: 38, fallDuration: 16.5, swayDuration: 4.3, delay: -9, color: '#A8DCFF', accent: '#E84C3D', kind: 'slipper' },
    { id: 3, left: '21%', size: 32, fallDuration: 14.5, swayDuration: 3.9, delay: -5, color: '#E84C3D', accent: '#FFFDF5', kind: 'can' },
    { id: 4, left: '31%', size: 30, fallDuration: 17.5, swayDuration: 4.5, delay: -12, color: '#FFFDF5', kind: 'paper' },
    { id: 5, left: '42%', size: 34, fallDuration: 15, swayDuration: 4.0, delay: -7, color: '#9BE7B8', kind: 'sprout' },
    { id: 6, left: '53%', size: 36, fallDuration: 16, swayDuration: 4.2, delay: -3, color: '#FBE37A', kind: 'peel' },
    { id: 7, left: '63%', size: 38, fallDuration: 14, swayDuration: 3.7, delay: -11, color: '#FFD6E8', accent: '#0F7A4D', kind: 'slipper' },
    { id: 8, left: '73%', size: 32, fallDuration: 17, swayDuration: 4.4, delay: -6, color: '#FBE37A', accent: '#FFFDF5', kind: 'can' },
    { id: 9, left: '83%', size: 34, fallDuration: 13.5, swayDuration: 3.8, delay: -14, color: '#7ED4A2', kind: 'leaf' },
    { id: 10, left: '92%', size: 30, fallDuration: 15.5, swayDuration: 4.1, delay: -4, color: '#FDF6E3', kind: 'paper' },
    { id: 11, left: '48%', size: 32, fallDuration: 18.5, swayDuration: 4.6, delay: -15, color: '#A8DCFF', accent: '#FFFDF5', kind: 'can' },
    { id: 12, left: '26%', size: 34, fallDuration: 15.8, swayDuration: 4.0, delay: -10, color: '#FBE37A', kind: 'peel' },
];

function FallingItemSvg({
    kind,
    color,
    accent = '#FFFDF5',
    size,
}: {
    kind: FallingItemKind;
    color: string;
    accent?: string;
    size: number;
}) {
    if (kind === 'slipper') {
        // Cartoon Pinoy rubber tsinelas (flip-flop)
        return (
            <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
                <path
                    d="M18 4C23.5 4 26.5 8.5 26 15.5C25.5 21 24.5 25.5 23.5 29C22.5 31.8 20.5 33 18 33C15.2 33 13 31.5 12.2 28.5C11.4 25.2 10.6 21 10 15.5C9.4 9 12.5 4 18 4Z"
                    fill={color}
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                />
                <path
                    d="M11.5 16.5C13.5 12.5 16 10.2 18 9.8C20 10.2 22.5 12.5 24.5 16.5"
                    stroke={accent}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M11.5 16.5C13.5 12.5 16 10.2 18 9.8C20 10.2 22.5 12.5 24.5 16.5"
                    stroke="#1A1D1A"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <circle
                    cx="18"
                    cy="9.8"
                    r="2"
                    fill={accent}
                    stroke="#1A1D1A"
                    strokeWidth="1.8"
                />
            </svg>
        );
    }

    if (kind === 'can') {
        // Cartoon soda / tumbang-preso tin can
        return (
            <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
                <rect
                    x="10"
                    y="7"
                    width="16"
                    height="23"
                    rx="3.5"
                    fill={color}
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                />
                <rect
                    x="10"
                    y="14"
                    width="16"
                    height="8"
                    fill={accent}
                    stroke="#1A1D1A"
                    strokeWidth="2"
                />
                <ellipse
                    cx="18"
                    cy="7.5"
                    rx="6.5"
                    ry="2.2"
                    fill="#E2E8F0"
                    stroke="#1A1D1A"
                    strokeWidth="2"
                />
                <path
                    d="M14.5 18H21.5"
                    stroke="#1A1D1A"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
                <path
                    d="M18 5.5L21 4.5"
                    stroke="#1A1D1A"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                />
            </svg>
        );
    }

    if (kind === 'paper') {
        // Cute cartoon crumpled paper trash ball
        return (
            <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
                <path
                    d="M12 8L19 6L26 9L30 16L27 24L21 29L12 28L7 22L8 14L12 8Z"
                    fill={color}
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                />
                <path
                    d="M12 13L18 16L24 12"
                    stroke="#1A1D1A"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M18 16L16 23L23 22"
                    stroke="#1A1D1A"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <path
                    d="M11 20L16 23"
                    stroke="#1A1D1A"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                />
            </svg>
        );
    }

    if (kind === 'peel') {
        // Cartoon banana peel
        return (
            <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
                <path
                    d="M18 7V11"
                    stroke="#1A1D1A"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                />
                <path
                    d="M18 11C13 13 8 18 6 25C10 24 14 21 16 17"
                    fill={color}
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                />
                <path
                    d="M18 11C23 13 28 18 30 25C26 24 22 21 20 17"
                    fill={color}
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                />
                <path
                    d="M16 11C15 17 15 23 18 28C21 23 21 17 20 11H16Z"
                    fill="#FFF3B0"
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                />
            </svg>
        );
    }

    if (kind === 'sprout') {
        // Double sprout leaf
        return (
            <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
                <path
                    d="M18 27C18 17 22 9 30 9C30 19 25 26 18 27Z"
                    fill={color}
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                />
                <path
                    d="M18 27C18 19 14 13 6 13C6 21 11 26 18 27Z"
                    fill={color}
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                />
                <path
                    d="M18 27V32"
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                />
            </svg>
        );
    }

    // Classic botanical orchard leaf
    return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
            <path
                d="M7 29C7 16 15 7 29 7C29 21 20 29 7 29Z"
                fill={color}
                stroke="#1A1D1A"
                strokeWidth="2.2"
                strokeLinejoin="round"
            />
            <path
                d="M7 29L24 12"
                stroke="#1A1D1A"
                strokeWidth="2"
                strokeLinecap="round"
            />
            <path
                d="M15 21L15 15M20 16L25 16"
                stroke="#1A1D1A"
                strokeWidth="1.6"
                strokeLinecap="round"
            />
        </svg>
    );
}

interface WindGustSpec {
    id: number;
    top: string;
    width: number;
    duration: number;
    delay: number;
    variant: 0 | 1;
}

const WIND_GUSTS: WindGustSpec[] = [
    { id: 1, top: '14%', width: 210, duration: 10.5, delay: -1.5, variant: 0 },
    { id: 2, top: '34%', width: 170, duration: 12.5, delay: -6.2, variant: 1 },
    { id: 3, top: '56%', width: 230, duration: 11.2, delay: -3.8, variant: 0 },
    { id: 4, top: '76%', width: 185, duration: 13.4, delay: -9.1, variant: 1 },
    { id: 5, top: '88%', width: 160, duration: 11.8, delay: -5.0, variant: 0 },
];

function WindGustSvg({
    width,
    variant,
}: {
    width: number;
    variant: 0 | 1;
}) {
    const height = Math.round(width * 0.28);

    if (variant === 0) {
        // Curled cartoon breeze streak with upper swirl
        return (
            <svg width={width} height={height} viewBox="0 0 220 62" fill="none">
                <path
                    d="M8 38C56 38 112 36 164 36C184 36 196 28 196 18C196 10 189 6 181 6C174 6 169 11 169 17C169 22 173 25 178 25"
                    stroke="#FFFDF5"
                    strokeWidth="4"
                    strokeLinecap="round"
                />
                <path
                    d="M38 50C82 50 124 49 162 49C174 49 182 53 182 57"
                    stroke="#9BE7B8"
                    strokeWidth="3"
                    strokeLinecap="round"
                />
                <path
                    d="M24 24C56 24 88 23 118 23"
                    stroke="#FFFDF5"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray="10 12"
                />
            </svg>
        );
    }

    // Playful double-ribbon wind gust
    return (
        <svg width={width} height={height} viewBox="0 0 220 62" fill="none">
            <path
                d="M12 24C64 24 120 26 172 26C190 26 202 33 202 42C202 49 196 54 189 54C183 54 179 49 179 44"
                stroke="#FFFDF5"
                strokeWidth="3.8"
                strokeLinecap="round"
            />
            <path
                d="M44 12C88 12 132 13 170 13"
                stroke="#FBE37A"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="14 10"
            />
        </svg>
    );
}

const FallingLeaves = memo(function FallingLeaves() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
            {/* Cartoon Wind Gusts Gliding Across Background */}
            {WIND_GUSTS.map((gust, index) => (
                <div
                    key={`wind-${gust.id}`}
                    className={`chikata-wind-glide absolute left-0 ${
                        index % 2 === 1 ? 'hidden sm:block' : ''
                    }`}
                    style={{
                        top: gust.top,
                        animationDuration: `${gust.duration}s`,
                        animationDelay: `${gust.delay}s`,
                    }}
                >
                    <WindGustSvg width={gust.width} variant={gust.variant} />
                </div>
            ))}

            {FALLING_ITEMS.map((item, index) => (
                <div
                    key={item.id}
                    className={`chikata-leaf-fall absolute top-0 ${
                        index % 2 === 1 ? 'hidden sm:block' : ''
                    }`}
                    style={{
                        left: item.left,
                        animationDuration: `${item.fallDuration}s`,
                        animationDelay: `${item.delay}s`,
                    }}
                >
                    <div
                        className="chikata-leaf-sway"
                        style={{
                            animationDuration: `${item.swayDuration}s`,
                            animationDelay: `${item.delay * 0.5}s`,
                        }}
                    >
                        <FallingItemSvg
                            kind={item.kind}
                            color={item.color}
                            accent={item.accent}
                            size={item.size}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
});

export default FallingLeaves;
