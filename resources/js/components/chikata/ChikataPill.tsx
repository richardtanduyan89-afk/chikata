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

const ICON_BADGE_TONES: Record<ChikataPillTone, string> = {
    cream: 'bg-[#9BE7B8] text-[#1A1D1A]',
    yellow: 'bg-[#FFFDF5] text-[#1A1D1A]',
    mint: 'bg-[#FFFDF5] text-[#0F7A4D]',
    sky: 'bg-[#FFFDF5] text-[#1A1D1A]',
    pink: 'bg-[#FFFDF5] text-[#1A1D1A]',
    coral: 'bg-[#FFFDF5] text-[#E84C3D]',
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
 * Shared accessible cartoon-paper header pill/label with a framed icon slot
 * for crisp readability, high contrast, and generous icon breathing room.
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
            ? icon
                ? 'gap-2 py-1 pl-1.5 pr-3 text-[11px] sm:text-xs'
                : 'gap-1.5 px-3 py-1 text-[11px] sm:text-xs'
            : icon
              ? 'gap-2.5 py-1.5 pl-2 pr-3.5 text-xs sm:text-[13px]'
              : 'gap-2 px-3.5 py-1.5 text-xs sm:text-[13px]';

    return (
        <div
            className={`inline-flex min-w-0 items-center rounded-xl border-2 border-[#1A1D1A] font-black tracking-wide uppercase shadow-[2px_2px_0_#1A1D1A] ${
                customBgClass ?? TONE_CLASSES[tone]
            } ${sizeClasses} ${className}`}
        >
            {icon && (
                <span
                    aria-hidden="true"
                    className={`flex shrink-0 items-center justify-center rounded-lg border-[1.5px] border-[#1A1D1A] ${
                        size === 'sm' ? 'h-5 w-5' : 'h-6 w-6'
                    } ${ICON_BADGE_TONES[tone]}`}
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
 * Shared accessible interactive button pill with framed icon slot,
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
            ? icon
                ? 'gap-2 py-1.5 pl-2 pr-3 text-[11px] sm:text-xs'
                : 'gap-1.5 px-3 py-1.5 text-[11px] sm:text-xs'
            : icon
              ? 'gap-2.5 py-2 pl-2.5 pr-4 text-xs sm:text-[13px]'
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
                    className={`flex shrink-0 items-center justify-center rounded-lg border-[1.5px] border-[#1A1D1A] ${
                        size === 'sm' ? 'h-5 w-5' : 'h-6 w-6'
                    } ${ICON_BADGE_TONES[tone]}`}
                >
                    {icon}
                </span>
            )}
            <span className="leading-none">{children}</span>
        </button>
    );
}
