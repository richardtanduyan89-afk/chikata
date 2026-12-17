import { memo } from 'react';

interface LeafSpec {
    id: number;
    left: string;
    size: number;
    fallDuration: number;
    swayDuration: number;
    delay: number;
    color: string;
    variant: 0 | 1 | 2;
}

const LEAVES: LeafSpec[] = [
    { id: 1, left: '5%', size: 34, fallDuration: 13, swayDuration: 3.6, delay: -2, color: '#9BE7B8', variant: 0 },
    { id: 2, left: '14%', size: 28, fallDuration: 16, swayDuration: 4.2, delay: -9, color: '#FBE37A', variant: 1 },
    { id: 3, left: '23%', size: 38, fallDuration: 14.5, swayDuration: 3.8, delay: -5, color: '#7ED4A2', variant: 2 },
    { id: 4, left: '34%', size: 26, fallDuration: 18, swayDuration: 4.6, delay: -12, color: '#FFD6E8', variant: 0 },
    { id: 5, left: '46%', size: 32, fallDuration: 15, swayDuration: 4.0, delay: -7, color: '#9BE7B8', variant: 1 },
    { id: 6, left: '58%', size: 30, fallDuration: 17, swayDuration: 4.4, delay: -3, color: '#FBE37A', variant: 2 },
    { id: 7, left: '68%', size: 36, fallDuration: 13.5, swayDuration: 3.5, delay: -11, color: '#7ED4A2', variant: 0 },
    { id: 8, left: '77%', size: 28, fallDuration: 16.5, swayDuration: 4.1, delay: -6, color: '#A8DCFF', variant: 1 },
    { id: 9, left: '86%', size: 34, fallDuration: 14, swayDuration: 3.9, delay: -14, color: '#9BE7B8', variant: 2 },
    { id: 10, left: '93%', size: 26, fallDuration: 15.5, swayDuration: 4.3, delay: -4, color: '#FFD6E8', variant: 0 },
];

function LeafSvg({
    variant,
    color,
    size,
}: {
    variant: 0 | 1 | 2;
    color: string;
    size: number;
}) {
    if (variant === 0) {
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

    if (variant === 1) {
        // Rounded tropical monstera-style leaf
        return (
            <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
                <path
                    d="M18 5C25 7 30 14 28 22C26 28 21 31 18 31C15 31 10 28 8 22C6 14 11 7 18 5Z"
                    fill={color}
                    stroke="#1A1D1A"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                />
                <path
                    d="M18 9V30"
                    stroke="#1A1D1A"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
                <path
                    d="M18 16L13 13M18 21L23 18"
                    stroke="#1A1D1A"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                />
            </svg>
        );
    }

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

const FallingLeaves = memo(function FallingLeaves() {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
            {LEAVES.map((leaf, index) => (
                <div
                    key={leaf.id}
                    className={`chikata-leaf-fall absolute top-0 ${
                        index % 2 === 1 ? 'hidden sm:block' : ''
                    }`}
                    style={{
                        left: leaf.left,
                        animationDuration: `${leaf.fallDuration}s`,
                        animationDelay: `${leaf.delay}s`,
                    }}
                >
                    <div
                        className="chikata-leaf-sway"
                        style={{
                            animationDuration: `${leaf.swayDuration}s`,
                            animationDelay: `${leaf.delay * 0.5}s`,
                        }}
                    >
                        <LeafSvg
                            variant={leaf.variant}
                            color={leaf.color}
                            size={leaf.size}
                        />
                    </div>
                </div>
            ))}
        </div>
    );
});

export default FallingLeaves;
