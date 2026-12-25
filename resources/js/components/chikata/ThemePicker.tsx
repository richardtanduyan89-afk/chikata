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
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleKey);
        };
    }, [open]);

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-label="Choose theme"
                aria-expanded={open}
                aria-haspopup="menu"
                title="Choose Theme"
                className={`chikata-btn flex shrink-0 items-center justify-center rounded-xl bg-[#FFD6E8] text-[#1A1D1A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBE37A] ${
                    compact ? 'h-8 w-8 sm:h-9 sm:w-9' : 'h-8 w-8'
                }`}
            >
                <Palette className="h-4 w-4" strokeWidth={2.5} />
            </button>

            {open && (
                <div
                    role="menu"
                    aria-label="Personal Themes"
                    className="chikata-panel-in absolute top-11 right-0 z-40 flex w-72 max-w-[calc(100vw-1.25rem)] flex-col gap-3 rounded-2xl border-2 border-[#1A1D1A] bg-[#FFFDF5] p-3.5 text-[#1A1D1A] shadow-[5px_5px_0_#1A1D1A] sm:w-80 sm:p-4"
                >
                    <div className="flex items-center justify-between gap-2 border-b-2 border-[#1A1D1A]/15 pb-2">
                        <span className="inline-flex items-center gap-2 text-xs font-black tracking-wide text-[#1A1D1A] uppercase sm:text-[13px]">
                            <span className="flex h-6 w-6 items-center justify-center rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FFD6E8]">
                                <Palette
                                    className="h-3.5 w-3.5 text-[#1A1D1A]"
                                    strokeWidth={2.5}
                                />
                            </span>
                            <span>Choose Theme</span>
                        </span>
                        <span className="rounded-lg border border-[#1A1D1A]/25 bg-[#FDF6E3] px-2 py-0.5 text-[10px] font-extrabold text-[#1A1D1A]/75">
                            {CHIKATA_THEMES.length} styles
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        {CHIKATA_THEMES.map((item) => {
                            const active = item.id === theme;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="menuitemradio"
                                    aria-checked={active}
                                    onClick={() => {
                                        onSelect(item.id);
                                        setOpen(false);
                                    }}
                                    className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-xs font-black text-[#1A1D1A] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--chikata-primary)] sm:text-[13px] ${
                                        active
                                            ? 'border-[#1A1D1A] bg-[#FBE37A] shadow-[2px_2px_0_#1A1D1A]'
                                            : 'border-[#1A1D1A]/20 bg-[#FDF6E3] hover:border-[#1A1D1A] hover:bg-[#FFFDF5]'
                                    }`}
                                >
                                    <span className="flex min-w-0 items-center gap-2">
                                        <span
                                            aria-hidden="true"
                                            className="h-4 w-4 shrink-0 rounded-full border-2 border-[#1A1D1A] shadow-[1px_1px_0_#1A1D1A]"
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
                                            className="h-4 w-4 shrink-0 text-[var(--chikata-primary)]"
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
