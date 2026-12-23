import { type PointerEvent, useRef } from 'react';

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
    const trackRef = useRef<HTMLDivElement | null>(null);
    const draggingRef = useRef(false);

    const activeIndex = Math.max(
        0,
        options.findIndex((o) => o.value === value),
    );
    const activeOption = options[activeIndex];

    const selectFromClientX = (clientX: number) => {
        const track = trackRef.current;
        if (!track) {
            return;
        }
        const rect = track.getBoundingClientRect();
        const ratio = Math.max(
            0,
            Math.min(0.9999, (clientX - rect.left) / rect.width),
        );
        const idx = Math.floor(ratio * options.length);
        if (options[idx] && options[idx].value !== value) {
            onChange(options[idx].value);
        }
    };

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        draggingRef.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        selectFromClientX(event.clientX);
    };

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (!draggingRef.current) {
            return;
        }
        selectFromClientX(event.clientX);
    };

    const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        if (!draggingRef.current) {
            return;
        }
        draggingRef.current = false;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
    };

    return (
        <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold tracking-wide text-[#1A1D1A] uppercase">
                {label}
            </span>

            {/* iOS-Style Smooth Sliding Segmented Control */}
            <div
                ref={trackRef}
                role="radiogroup"
                aria-label={label}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                className="relative grid touch-pan-y grid-cols-3 rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] p-1 shadow-[3px_3px_0_#1A1D1A] select-none cursor-pointer"
            >
                {/* Sliding Active Pill Thumb */}
                <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-1 bottom-1 left-1 rounded-xl border-2 border-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A] transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${activeOption.activeBg}`}
                    style={{
                        width: `calc((100% - 0.5rem) / ${options.length})`,
                        transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
                    }}
                />

                {options.map((option) => {
                    const selected = option.value === value;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => onChange(option.value)}
                            className={`relative z-10 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold uppercase transition-colors duration-200 ${
                                selected
                                    ? 'text-[#1A1D1A]'
                                    : 'text-[#1A1D1A]/55 hover:text-[#1A1D1A]/85'
                            }`}
                        >
                            {option.icon && renderIcon(option.icon)}
                            <span>{option.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
