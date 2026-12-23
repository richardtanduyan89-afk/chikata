import { useCallback, useState } from 'react';
import { translate as translateRoute } from '@/actions/App/Http/Controllers/ChikataController';
import { chikataPost } from '@/lib/chikata-echo';

export type TranslateTarget = 'en' | 'tl';

const clientCache = new Map<string, string>();

async function fetchDirectGoogle(
    text: string,
    target: TranslateTarget,
): Promise<string | null> {
    try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${target}&dt=t&q=${encodeURIComponent(text)}`;
        const res = await fetch(url);
        if (!res.ok) {
            return null;
        }
        const json = (await res.json()) as unknown;
        if (Array.isArray(json) && Array.isArray(json[0])) {
            const joined = (json[0] as unknown[])
                .map((seg) =>
                    Array.isArray(seg) && typeof seg[0] === 'string'
                        ? seg[0]
                        : '',
                )
                .join('')
                .trim();
            if (joined && joined.toLowerCase() !== text.toLowerCase()) {
                return joined;
            }
        }
    } catch {
        // Fall through to MyMemory
    }
    return null;
}

async function fetchDirectMyMemory(
    text: string,
    target: TranslateTarget,
): Promise<string | null> {
    const sources = target === 'en' ? ['ceb', 'tl'] : ['ceb', 'en'];
    for (const source of sources) {
        try {
            const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${source}|${target}`;
            const res = await fetch(url);
            if (!res.ok) {
                continue;
            }
            const json = (await res.json()) as {
                responseData?: { translatedText?: string };
            };
            const translated = json.responseData?.translatedText?.trim();
            if (
                translated &&
                !translated.toUpperCase().includes('MYMEMORY WARNING') &&
                translated.toLowerCase() !== text.toLowerCase()
            ) {
                return translated;
            }
        } catch {
            // Try next pair
        }
    }
    return null;
}

export function useChikataTranslate() {
    const [loadingKey, setLoadingKey] = useState<string | null>(null);
    const [translations, setTranslations] = useState<Record<string, string>>(
        {},
    );
    const [activeLang, setActiveLang] = useState<
        Record<string, TranslateTarget>
    >({});
    const [flipped, setFlipped] = useState<Record<string, boolean>>({});

    const translateTo = useCallback(
        async (key: string, text: string, target: TranslateTarget) => {
            const clean = text.trim();
            if (!clean) {
                return;
            }

            const cacheKey = `${target}:${clean}`;
            const cached = clientCache.get(cacheKey);
            if (cached) {
                setTranslations((prev) => ({ ...prev, [key]: cached }));
                setActiveLang((prev) => ({ ...prev, [key]: target }));
                setFlipped((prev) => ({ ...prev, [key]: true }));
                return;
            }

            setLoadingKey(key);
            try {
                let result: string | null = null;

                // 1. Try server endpoint first (uses shared 30-day cache)
                try {
                    const res = await chikataPost<{
                        translated: string;
                        fallback?: boolean;
                    }>(translateRoute.url(), { text: clean, target });
                    if (
                        !res.fallback &&
                        res.translated &&
                        res.translated.toLowerCase() !== clean.toLowerCase()
                    ) {
                        result = res.translated;
                    }
                } catch {
                    // Server failed or blocked; continue to browser-direct fallback
                }

                // 2. Browser-direct fallback (uses user's own IP, bypasses Render datacenter rate-limits)
                if (!result) {
                    result =
                        (await fetchDirectGoogle(clean, target)) ??
                        (await fetchDirectMyMemory(clean, target));
                }

                if (result) {
                    clientCache.set(cacheKey, result);
                }

                setTranslations((prev) => ({
                    ...prev,
                    [key]: result ?? clean,
                }));
                setActiveLang((prev) => ({ ...prev, [key]: target }));
                setFlipped((prev) => ({ ...prev, [key]: true }));
            } finally {
                setLoadingKey((curr) => (curr === key ? null : curr));
            }
        },
        [],
    );

    const resetFlip = useCallback((key: string) => {
        setFlipped((prev) => {
            if (!prev[key]) {
                return prev;
            }
            return { ...prev, [key]: false };
        });
    }, []);

    return {
        loadingKey,
        translations,
        activeLang,
        flipped,
        translateTo,
        resetFlip,
    };
}
