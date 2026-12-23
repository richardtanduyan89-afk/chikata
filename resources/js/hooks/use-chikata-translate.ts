import { useCallback, useState } from 'react';
import { translate as translateRoute } from '@/actions/App/Http/Controllers/ChikataController';
import { chikataPost } from '@/lib/chikata-echo';

export type TranslateTarget = 'en' | 'tl';

const clientCache = new Map<string, string>();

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
                const res = await chikataPost<{
                    translated: string;
                    fallback?: boolean;
                }>(translateRoute.url(), { text: clean, target });
                const result = res.translated || clean;
                if (!res.fallback) {
                    clientCache.set(cacheKey, result);
                }
                setTranslations((prev) => ({ ...prev, [key]: result }));
                setActiveLang((prev) => ({ ...prev, [key]: target }));
                setFlipped((prev) => ({ ...prev, [key]: true }));
            } catch {
                setTranslations((prev) => ({ ...prev, [key]: clean }));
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
