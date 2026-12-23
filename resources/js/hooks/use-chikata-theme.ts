import { useCallback, useEffect, useState } from 'react';

export type ChikataThemeId =
    | 'pasko'
    | 'classic'
    | 'midnight'
    | 'sakura'
    | 'ocean'
    | 'sunset'
    | 'lavender'
    | 'espresso';

export interface ChikataThemeConfig {
    id: ChikataThemeId;
    label: string;
    bgClass: string;
    swatch: string;
    accentBg: string;
    isChristmas: boolean;
}

export const CHIKATA_THEMES: ChikataThemeConfig[] = [
    {
        id: 'pasko',
        label: 'Pasko',
        bgClass: 'bg-[#0F7A4D]',
        swatch: '#0F7A4D',
        accentBg: 'bg-[#E84C3D]',
        isChristmas: true,
    },
    {
        id: 'classic',
        label: 'Classic',
        bgClass: 'bg-[#0F7A4D]',
        swatch: '#1E9B63',
        accentBg: 'bg-[#9BE7B8]',
        isChristmas: false,
    },
    {
        id: 'midnight',
        label: 'Midnight',
        bgClass: 'bg-[#141B2D]',
        swatch: '#1E2942',
        accentBg: 'bg-[#A8DCFF]',
        isChristmas: false,
    },
    {
        id: 'sakura',
        label: 'Sakura',
        bgClass: 'bg-[#C94F7C]',
        swatch: '#E06D94',
        accentBg: 'bg-[#FFD6E8]',
        isChristmas: false,
    },
    {
        id: 'ocean',
        label: 'Ocean',
        bgClass: 'bg-[#0E6BA8]',
        swatch: '#1A8CD8',
        accentBg: 'bg-[#A8DCFF]',
        isChristmas: false,
    },
    {
        id: 'sunset',
        label: 'Sunset',
        bgClass: 'bg-[#C85A32]',
        swatch: '#E37447',
        accentBg: 'bg-[#FBE37A]',
        isChristmas: false,
    },
    {
        id: 'lavender',
        label: 'Lavender',
        bgClass: 'bg-[#6D4C9E]',
        swatch: '#9B72CF',
        accentBg: 'bg-[#FFD6E8]',
        isChristmas: false,
    },
    {
        id: 'espresso',
        label: 'Kape',
        bgClass: 'bg-[#3B2A22]',
        swatch: '#5C4033',
        accentBg: 'bg-[#FBE37A]',
        isChristmas: false,
    },
];

const VALID_THEME_IDS = new Set<string>(CHIKATA_THEMES.map((t) => t.id));
const STORAGE_KEY = 'chikata_theme';

export function getThemeConfig(id: ChikataThemeId): ChikataThemeConfig {
    return CHIKATA_THEMES.find((t) => t.id === id) ?? CHIKATA_THEMES[0];
}

export function useChikataTheme() {
    const [theme, setThemeState] = useState<ChikataThemeId>(() => {
        if (typeof window === 'undefined') {
            return 'pasko';
        }
        try {
            const saved = window.localStorage.getItem(STORAGE_KEY);
            if (saved && VALID_THEME_IDS.has(saved)) {
                return saved as ChikataThemeId;
            }
        } catch {
            // Ignore storage errors in private browsing
        }
        return 'pasko';
    });

    useEffect(() => {
        try {
            window.localStorage.setItem(STORAGE_KEY, theme);
        } catch {
            // Ignore storage errors
        }
    }, [theme]);

    const setTheme = useCallback((next: ChikataThemeId) => {
        setThemeState(next);
    }, []);

    return {
        theme,
        themeConfig: getThemeConfig(theme),
        setTheme,
    };
}
