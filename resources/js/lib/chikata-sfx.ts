let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') {
        return null;
    }

    const Ctx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;

    if (!Ctx) {
        return null;
    }

    if (!audioCtx) {
        audioCtx = new Ctx();
    }

    if (audioCtx.state === 'suspended') {
        void audioCtx.resume();
    }

    return audioCtx;
}

function playTone(
    freq: number,
    durationSec: number,
    delaySec = 0,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
): void {
    const ctx = getAudioContext();
    if (!ctx) {
        return;
    }

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
}

export const chikataSfx = {
    match(): void {
        playTone(523.25, 0.12, 0, 'triangle', 0.09);
        playTone(659.25, 0.18, 0.09, 'triangle', 0.09);
    },
    message(): void {
        playTone(740, 0.07, 0, 'sine', 0.06);
    },
    disconnect(): void {
        playTone(440, 0.12, 0, 'triangle', 0.06);
        playTone(330, 0.16, 0.1, 'triangle', 0.06);
    },
    win(): void {
        playTone(523.25, 0.1, 0, 'triangle', 0.08);
        playTone(659.25, 0.1, 0.08, 'triangle', 0.08);
        playTone(783.99, 0.18, 0.16, 'triangle', 0.09);
    },
    lose(): void {
        playTone(392, 0.12, 0, 'triangle', 0.07);
        playTone(311.13, 0.18, 0.11, 'triangle', 0.07);
    },
    draw(): void {
        playTone(493.88, 0.1, 0, 'sine', 0.07);
        playTone(493.88, 0.12, 0.12, 'sine', 0.07);
    },
    shutter(): void {
        playTone(980, 0.04, 0, 'square', 0.05);
        playTone(620, 0.06, 0.045, 'triangle', 0.06);
    },
};
