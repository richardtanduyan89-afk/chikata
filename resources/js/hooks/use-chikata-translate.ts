import { useCallback, useState } from 'react';
import { translate as translateRoute } from '@/actions/App/Http/Controllers/ChikataController';
import { chikataPost } from '@/lib/chikata-echo';

const clientCache = new Map<string, string>();

export function useChikataTranslate() {
    const [loadingKey, setLoadingKey] = useState<string | null>(null);
    const [translations, setTranslations] = useState<Record<string, string>>(
        {},
    );
    const [flipped, setFlipped] = useState<Record<string, boolean>>({});

    const toggleTranslate = useCallback(
        async (key: string, text: string, target: 'en' | 'tl' | 'ceb' = 'en') => {
            const clean = text.trim();
            if (!clean) {
                return;
            }

            // If already flipped to translated view, flip smoothly back to original
            if (flipped[key]) {
                setFlipped((prev) => ({ ...prev, [key]: false }));
                return;
            }

            const cacheKey = `${target}:${clean}`;
            const cached = clientCache.get(cacheKey);
            if (cached) {
                setTranslations((prev) => ({ ...prev, [key]: cached }));
                setFlipped((prev) => ({ ...prev, [key]: true }));
                return;
            }

            setLoadingKey(key);
            try {
                const res = await chikataPost<{ translated: string }>(
                    translateRoute.url(),
                    { text: clean, target },
                );
                const result = res.translated || clean;
                clientCache.set(cacheKey, result);
                setTranslations((prev) => ({ ...prev, [key]: result }));
                setFlipped((prev) => ({ ...prev, [key]: true }));
            } catch {
                setTranslations((prev) => ({ ...prev, [key]: clean }));
                setFlipped((prev) => ({ ...prev, [key]: true }));
            } finally {
                setLoadingKey((curr) => (curr === key ? null : curr));
            }
        },
        [flipped],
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
        flipped,
        toggleTranslate,
        resetFlip,
    };
}
