import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ChikataPillTone =
    | 'cream'
    | 'yellow'
    | 'mint'
    | 'sky'
    | 'pink'
    | 'coral';

const TONE_CLASSES: Record<ChikataPillTone, string> = {
    cream: 'bg-[#FFFDF5] text-[#1A1D1A]',
    yellow: 'bg-[#FBE37A] text-[#1A1D1A]',
    mint: 'bg-[#9BE7B8] text-[#1A1D1A]',
    sky: 'bg-[#A8DCFF] text-[#1A1D1A]',
    pink: 'bg-[#FFD6E8] text-[#1A1D1A]',
    coral: 'bg-[#E84C3D] text-[#FFFDF5]',
};

interface ChikataPillBaseProps {
    icon?: ReactNode;
    children: ReactNode;
    tone?: ChikataPillTone;
    /** Optional custom background Tailwind class (overrides tone bg) */
    customBgClass?: string;
    size?: 'sm' | 'md';
    className?: string;
}

/**
 * Shared accessible cartoon-paper header pill/label with clean direct icon placement,
 * crisp readability, high contrast, and balanced padding.
 */
export function ChikataPill({
    icon,
    children,
    tone = 'cream',
    customBgClass,
    size = 'md',
    className = '',
}: ChikataPillBaseProps) {
    const sizeClasses =
        size === 'sm'
            ? 'gap-2 px-3 py-1.5 text-[11px] sm:text-xs'
            : 'gap-2 px-3.5 py-2 text-xs sm:text-[13px]';

    return (
        <div
            className={`inline-flex min-w-0 items-center rounded-xl border-2 border-[#1A1D1A] font-black tracking-wide uppercase shadow-[2px_2px_0_#1A1D1A] ${
                customBgClass ?? TONE_CLASSES[tone]
            } ${sizeClasses} ${className}`}
        >
            {icon && (
                <span
                    aria-hidden="true"
                    className="flex shrink-0 items-center justify-center"
                >
                    {icon}
                </span>
            )}
            <span className="truncate leading-none">{children}</span>
        </div>
    );
}

interface ChikataActionPillProps
    extends ChikataPillBaseProps,
        Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'> {}

/**
 * Shared accessible interactive button pill with clean direct icon placement,
 * generous touch padding, and keyboard focus ring.
 */
export function ChikataActionPill({
    icon,
    children,
    tone = 'yellow',
    customBgClass,
    size = 'sm',
    className = '',
    type = 'button',
    ...rest
}: ChikataActionPillProps) {
    const sizeClasses =
        size === 'sm'
            ? 'gap-2 px-3 py-1.5 text-[11px] sm:text-xs'
            : 'gap-2 px-4 py-2 text-xs sm:text-[13px]';

    return (
        <button
            type={type}
            className={`chikata-btn inline-flex shrink-0 items-center justify-center rounded-xl font-black tracking-wide uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBE37A] disabled:cursor-not-allowed disabled:opacity-50 ${
                customBgClass ?? TONE_CLASSES[tone]
            } ${sizeClasses} ${className}`}
            {...rest}
        >
            {icon && (
                <span
                    aria-hidden="true"
                    className="flex shrink-0 items-center justify-center"
                >
                    {icon}
                </span>
            )}
            <span className="leading-none">{children}</span>
        </button>
    );
}
