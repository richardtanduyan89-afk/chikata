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

const FallingLeaves = memo(function FallingLeaves() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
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
