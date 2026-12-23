import { useEffect, useState } from 'react';
import ChikataLogo from '@/components/chikata/ChikataLogo';
import {
    ChristmasLights,
    SnowmanBuddy,
} from '@/components/chikata/ChristmasDecor';
import FallingLeaves from '@/components/chikata/FallingLeaves';
import {
    type ChikataThemeId,
    getThemeConfig,
} from '@/hooks/use-chikata-theme';

interface SplashLoaderProps {
    theme?: ChikataThemeId;
    onFinish: () => void;
}

export default function SplashLoader({
    theme = 'pasko',
    onFinish,
}: SplashLoaderProps) {
    const [phase, setPhase] = useState<'loading' | 'hello' | 'exiting'>(
        'loading',
    );
    const [progress, setProgress] = useState(18);
    const config = getThemeConfig(theme);

    useEffect(() => {
        if (
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            onFinish();
            return;
        }

        const t1 = window.setTimeout(() => setProgress(68), 160);
        const t2 = window.setTimeout(() => {
            setProgress(100);
            setPhase('hello');
        }, 720);
        const t3 = window.setTimeout(() => setPhase('exiting'), 1650);
        const t4 = window.setTimeout(() => onFinish(), 1950);

        return () => {
            window.clearTimeout(t1);
            window.clearTimeout(t2);
            window.clearTimeout(t3);
            window.clearTimeout(t4);
        };
    }, [onFinish]);

    return (
        <div
            className={`chikata-paper chikata-dots fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 px-4 text-[#1A1D1A] transition-opacity duration-300 ${config.bgClass} ${
                phase === 'exiting'
                    ? 'pointer-events-none opacity-0'
                    : 'opacity-100'
            }`}
        >
            {config.isChristmas && <ChristmasLights />}
            <FallingLeaves theme={theme} />
            {config.isChristmas && <SnowmanBuddy />}

            <div className="relative z-10 flex flex-col items-center gap-4">
                <ChikataLogo
                    showHello={phase !== 'loading'}
                    interactive={false}
                    showSantaHat={config.isChristmas}
                />

                {/* Cute Cartoon-Paper Progress Bar / Greeting Pill */}
                <div className="flex h-10 items-center justify-center">
                    {phase === 'loading' ? (
                        <div className="h-4 w-52 overflow-hidden rounded-full border-2 border-[#1A1D1A] bg-[#FFFDF5] p-0.5 shadow-[3px_3px_0_#1A1D1A]">
                            <div
                                className="h-full rounded-full bg-[#FBE37A] transition-all duration-500 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    ) : (
                        <span className="chikata-panel-in rounded-full border-2 border-[#1A1D1A] bg-[#FBE37A] px-4 py-1.5 text-xs font-black tracking-wide text-[#1A1D1A] uppercase shadow-[3px_3px_0_#1A1D1A]">
                            {config.isChristmas
                                ? 'Maligayang Pasko! Welcome to Chikata!'
                                : 'Welcome to Chikata!'}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
