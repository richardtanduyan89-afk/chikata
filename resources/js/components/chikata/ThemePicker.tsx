import { Check, Palette } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    CHIKATA_THEMES,
    type ChikataThemeId,
} from '@/hooks/use-chikata-theme';

interface ThemePickerProps {
    theme: ChikataThemeId;
    onSelect: (theme: ChikataThemeId) => void;
    compact?: boolean;
}

export default function ThemePicker({
    theme,
    onSelect,
    compact = false,
}: ThemePickerProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!open) {
            return;
        }
        const handleOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [open]);

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-label="Choose theme"
                title="Choose Theme"
                className={`chikata-btn flex shrink-0 items-center justify-center rounded-xl bg-[#FFD6E8] text-[#1A1D1A] ${
                    compact ? 'h-8 w-8 sm:h-9 sm:w-9' : 'h-8 w-8'
                }`}
            >
                <Palette className="h-4 w-4" strokeWidth={2.5} />
            </button>

            {open && (
                <div className="absolute top-10 right-0 z-40 flex w-56 max-w-[calc(100vw-1.25rem)] flex-col gap-2 rounded-2xl border-2 border-[#1A1D1A] bg-[#FFFDF5] p-2.5 shadow-[4px_4px_0_#1A1D1A] sm:w-60">
                    <span className="px-1 text-[10px] font-black tracking-wide text-[#1A1D1A]/60 uppercase">
                        Choose Your Theme
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                        {CHIKATA_THEMES.map((item) => {
                            const active = item.id === theme;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => {
                                        onSelect(item.id);
                                        setOpen(false);
                                    }}
                                    className={`flex items-center justify-between gap-1.5 rounded-xl border-2 px-2 py-1.5 text-left text-[11px] font-black text-[#1A1D1A] transition ${
                                        active
                                            ? 'border-[#1A1D1A] bg-[#FBE37A] shadow-[2px_2px_0_#1A1D1A]'
                                            : 'border-transparent bg-[#FDF6E3] hover:border-[#1A1D1A]/25'
                                    }`}
                                >
                                    <span className="flex min-w-0 items-center gap-1.5">
                                        <span
                                            className="h-3 w-3 shrink-0 rounded-full border-2 border-[#1A1D1A]"
                                            style={{
                                                backgroundColor: item.swatch,
                                            }}
                                        />
                                        <span className="truncate">
                                            {item.label}
                                        </span>
                                    </span>
                                    {active && (
                                        <Check
                                            className="h-3 w-3 shrink-0"
                                            strokeWidth={3}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
