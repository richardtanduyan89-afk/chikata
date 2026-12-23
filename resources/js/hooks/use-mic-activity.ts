import { useEffect, useState } from 'react';

const SPEAK_THRESHOLD = 0.032;
const HOLD_MS = 320;
const POLL_MS = 120;

export function useMicActivity(
    stream: MediaStream | null,
    enabled: boolean,
): boolean {
    const [isSpeaking, setIsSpeaking] = useState(false);

    useEffect(() => {
        if (!stream || !enabled || stream.getAudioTracks().length === 0) {
            setIsSpeaking(false);
            return;
        }

        const AudioCtx =
            window.AudioContext ??
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
                .webkitAudioContext;

        if (!AudioCtx) {
            setIsSpeaking(false);
            return;
        }

        let audioCtx: AudioContext | null = null;
        let source: MediaStreamAudioSourceNode | null = null;
        let analyser: AnalyserNode | null = null;
        let lastSpokeAt = 0;
        let active = true;

        try {
            audioCtx = new AudioCtx();
            source = audioCtx.createMediaStreamSource(stream);
            analyser = audioCtx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.5;
            source.connect(analyser);
        } catch {
            setIsSpeaking(false);
            return;
        }

        const data = new Uint8Array(analyser.fftSize);
        let currentlySpeaking = false;

        const interval = window.setInterval(() => {
            if (!active || !analyser || !audioCtx || document.hidden) {
                return;
            }

            if (audioCtx.state === 'suspended') {
                void audioCtx.resume().catch(() => {});
                return;
            }

            analyser.getByteTimeDomainData(data);
            let sumSquares = 0;
            for (let i = 0; i < data.length; i++) {
                const normalized = (data[i] - 128) / 128;
                sumSquares += normalized * normalized;
            }
            const rms = Math.sqrt(sumSquares / data.length);
            const now = Date.now();

            if (rms >= SPEAK_THRESHOLD) {
                lastSpokeAt = now;
                if (!currentlySpeaking) {
                    currentlySpeaking = true;
                    setIsSpeaking(true);
                }
            } else if (currentlySpeaking && now - lastSpokeAt > HOLD_MS) {
                currentlySpeaking = false;
                setIsSpeaking(false);
            }
        }, POLL_MS);

        return () => {
            active = false;
            window.clearInterval(interval);
            try {
                source?.disconnect();
                analyser?.disconnect();
                void audioCtx?.close();
            } catch {
                // Ignore cleanup errors on already-closed AudioContext
            }
            setIsSpeaking(false);
        };
    }, [stream, enabled]);

    return isSpeaking;
}
