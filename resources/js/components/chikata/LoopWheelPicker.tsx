import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type PointerEvent, type WheelEvent, useRef, useState } from 'react';

export interface WheelOption<T extends string> {
    value: T;
    label: string;
    icon?: 'boy' | 'girl';
    activeBg: string;
}

interface LoopWheelPickerProps<T extends string> {
    label: string;
    options: WheelOption<T>[];
    value: T;
    onChange: (next: T) => void;
    renderIcon: (kind: 'boy' | 'girl') => React.ReactNode;
}

export default function LoopWheelPicker<T extends string>({
    label,
    options,
    value,
    onChange,
    renderIcon,
}: LoopWheelPickerProps<T>) {
    const [dragX, setDragX] = useState(0);
    const [nudge, setNudge] = useState<'left' | 'right' | null>(null);
    const pointerStartXRef = useRef<number | null>(null);
    const wheelCooldownRef = useRef(0);
    const nudgeTimerRef = useRef<number | null>(null);

    const len = options.length;
    const activeIndex = Math.max(
        0,
        options.findIndex((o) => o.value === value),
    );
    const prevOpt = options[(activeIndex - 1 + len) % len];
    const currOpt = options[activeIndex];
    const nextOpt = options[(activeIndex + 1) % len];

    const step = (delta: -1 | 1) => {
        const nextIndex = (activeIndex + delta + len) % len;
        onChange(options[nextIndex].value);

        setNudge(delta > 0 ? 'left' : 'right');
        if (nudgeTimerRef.current !== null) {
            window.clearTimeout(nudgeTimerRef.current);
        }
        nudgeTimerRef.current = window.setTimeout(() => {
            setNudge(null);
            nudgeTimerRef.current = null;
        }, 160);
    };

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        pointerStartXRef.current = event.clientX;
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (pointerStartXRef.current === null) {
            return;
        }
        const diff = event.clientX - pointerStartXRef.current;
        setDragX(Math.max(-44, Math.min(44, diff)));
    };

    const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        if (pointerStartXRef.current === null) {
            return;
        }
        const diff = event.clientX - pointerStartXRef.current;
        pointerStartXRef.current = null;
        setDragX(0);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }

        if (diff <= -24) {
            step(1);
        } else if (diff >= 24) {
            step(-1);
        }
    };

    const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
        const now = Date.now();
        if (now - wheelCooldownRef.current < 180) {
            return;
        }
        const delta =
            Math.abs(event.deltaX) > Math.abs(event.deltaY)
                ? event.deltaX
                : event.deltaY;
        if (Math.abs(delta) < 8) {
            return;
        }
        wheelCooldownRef.current = now;
        step(delta > 0 ? 1 : -1);
    };

    const translatePx =
        dragX !== 0
            ? dragX
            : nudge === 'left'
              ? -12
              : nudge === 'right'
                ? 12
                : 0;

    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-wide text-[#1A1D1A] uppercase">
                    {label}
                </span>
                <span className="text-[10px] font-bold text-[#1A1D1A]/45">
                    Swipe or tap
                </span>
            </div>

            <div className="relative pt-2">
                {/* Center Cartoon Pointer Arrow pointing at active gender */}
                <svg
                    aria-hidden="true"
                    viewBox="0 0 20 12"
                    fill="none"
                    className="pointer-events-none absolute top-0 left-1/2 z-20 h-3 w-5 -translate-x-1/2"
                >
                    <path
                        d="M2 2H18L10 10.5L2 2Z"
                        fill="#E84C3D"
                        stroke="#1A1D1A"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                    />
                </svg>

                {/* Horizontal Infinite-Loop Track */}
                <div
                    onWheel={handleWheel}
                    className="relative flex items-center gap-1 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-1 py-1.5 shadow-[3px_3px_0_#1A1D1A]"
                >
                    <button
                        type="button"
                        onClick={() => step(-1)}
                        aria-label={`Previous ${label}`}
                        className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg text-[#1A1D1A]/75 transition hover:bg-[#1A1D1A]/10 hover:text-[#1A1D1A]"
                    >
                        <ChevronLeft className="h-4 w-4" strokeWidth={2.75} />
                    </button>

                    <div
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerEnd}
                        onPointerCancel={handlePointerEnd}
                        className="relative grid grow touch-pan-y grid-cols-3 items-center gap-1 overflow-hidden select-none cursor-grab active:cursor-grabbing"
                    >
                        <div
                            className="col-span-3 grid grid-cols-3 items-center gap-1.5 transition-transform duration-150 ease-out"
                            style={{
                                transform: `translate3d(${translatePx}px, 0, 0)`,
                            }}
                        >
                            {/* Left (Previous) Loop Item */}
                            <button
                                type="button"
                                onClick={() => step(-1)}
                                className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#1A1D1A]/25 bg-[#FFFDF5]/80 px-1.5 text-[10px] font-extrabold text-[#1A1D1A]/55 uppercase transition hover:opacity-90"
                            >
                                {prevOpt.icon && renderIcon(prevOpt.icon)}
                                <span className="truncate">{prevOpt.label}</span>
                            </button>

                            {/* Center (Active Pointed) Item */}
                            <div
                                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 border-[#1A1D1A] px-2 text-xs font-black text-[#1A1D1A] uppercase shadow-[2px_2px_0_#1A1D1A] transition-colors duration-150 ${currOpt.activeBg}`}
                            >
                                {currOpt.icon && renderIcon(currOpt.icon)}
                                <span className="truncate">{currOpt.label}</span>
                            </div>

                            {/* Right (Next) Loop Item */}
                            <button
                                type="button"
                                onClick={() => step(1)}
                                className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#1A1D1A]/25 bg-[#FFFDF5]/80 px-1.5 text-[10px] font-extrabold text-[#1A1D1A]/55 uppercase transition hover:opacity-90"
                            >
                                {nextOpt.icon && renderIcon(nextOpt.icon)}
                                <span className="truncate">{nextOpt.label}</span>
                            </button>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => step(1)}
                        aria-label={`Next ${label}`}
                        className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg text-[#1A1D1A]/75 transition hover:bg-[#1A1D1A]/10 hover:text-[#1A1D1A]"
                    >
                        <ChevronRight className="h-4 w-4" strokeWidth={2.75} />
                    </button>
                </div>
            </div>
        </div>
    );
}
