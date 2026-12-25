import {
    Camera,
    CameraOff,
    Check,
    HelpCircle,
    ShieldAlert,
    Video,
    X,
} from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import ChikataLogo from '@/components/chikata/ChikataLogo';
import { ChikataPill } from '@/components/chikata/ChikataPill';
import {
    ChristmasLights,
    SnowmanBuddy,
} from '@/components/chikata/ChristmasDecor';
import FallingLeaves from '@/components/chikata/FallingLeaves';
import LoopWheelPicker from '@/components/chikata/LoopWheelPicker';
import ThemePicker from '@/components/chikata/ThemePicker';
import {
    type ChikataThemeId,
    getThemeConfig,
} from '@/hooks/use-chikata-theme';
import type {
    MeetPreference,
    PeerGender,
    StartChatProfile,
} from '@/hooks/use-chikata-webrtc';

const TAG_COLORS = [
    'bg-[#FBE37A]',
    'bg-[#FFD6E8]',
    'bg-[#A8DCFF]',
    'bg-[#9BE7B8]',
];

function GenderIcon({ kind }: { kind: 'boy' | 'girl' }) {
    if (kind === 'boy') {
        return (
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 shrink-0"
            >
                <circle cx="10" cy="14" r="5" />
                <path d="M19 5l-5.4 5.4" />
                <path d="M14 5h5v5" />
            </svg>
        );
    }

    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 shrink-0"
        >
            <circle cx="12" cy="9" r="5" />
            <path d="M12 14v7" />
            <path d="M9 18h6" />
        </svg>
    );
}

const GENDER_OPTIONS: {
    value: PeerGender;
    label: string;
    icon?: 'boy' | 'girl';
    activeBg: string;
}[] = [
    { value: 'boy', label: 'Boy', icon: 'boy', activeBg: 'bg-[#A8DCFF]' },
    { value: 'girl', label: 'Girl', icon: 'girl', activeBg: 'bg-[#FFD6E8]' },
    {
        value: 'other',
        label: 'Anyone',
        activeBg: 'bg-[#FBE37A]',
    },
];

const PREFER_OPTIONS: {
    value: MeetPreference;
    label: string;
    icon?: 'boy' | 'girl';
    activeBg: string;
}[] = [
    { value: 'boy', label: 'Boy', icon: 'boy', activeBg: 'bg-[#A8DCFF]' },
    { value: 'girl', label: 'Girl', icon: 'girl', activeBg: 'bg-[#FFD6E8]' },
    {
        value: 'any',
        label: 'Anyone',
        activeBg: 'bg-[#9BE7B8]',
    },
];

interface LandingProps {
    theme: ChikataThemeId;
    onSelectTheme: (theme: ChikataThemeId) => void;
    onlineCount: number;
    isStarting: boolean;
    error: string | null;
    onStart: (profile: StartChatProfile) => void;
}

export default function Landing({
    theme,
    onSelectTheme,
    onlineCount,
    isStarting,
    error,
    onStart,
}: LandingProps) {
    const themeConfig = getThemeConfig(theme);
    const [nickname, setNickname] = useState('');
    const [nicknameError, setNicknameError] = useState<string | null>(null);
    const [showAbout, setShowAbout] = useState(false);
    const [ageConfirmed, setAgeConfirmed] = useState<boolean>(() => {
        if (typeof window === 'undefined') {
            return true;
        }
        try {
            return window.sessionStorage.getItem('chikata_age_ok') === '1';
        } catch {
            return false;
        }
    });
    const [underAgeBlocked, setUnderAgeBlocked] = useState(false);
    const [gender, setGender] = useState<PeerGender>('other');
    const [prefer, setPrefer] = useState<MeetPreference>('any');
    const [tagInput, setTagInput] = useState('');
    const [interests, setInterests] = useState<string[]>([]);
    const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const previewVideoRef = useRef<HTMLVideoElement | null>(null);

    const handleConfirmAdult = () => {
        setUnderAgeBlocked(false);
        setAgeConfirmed(true);
        try {
            window.sessionStorage.setItem('chikata_age_ok', '1');
        } catch {
            // Ignore storage errors in private browsing
        }
    };

    const stopPreview = () => {
        if (previewStream) {
            previewStream.getTracks().forEach((track) => track.stop());
            setPreviewStream(null);
        }
    };

    const toggleCamCheck = async () => {
        setPreviewError(null);
        if (previewStream) {
            stopPreview();
            return;
        }

        if (!navigator.mediaDevices?.getUserMedia) {
            setPreviewError('Camera requires HTTPS or localhost.');
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 360 } },
                audio: false,
            });
            setPreviewStream(stream);
        } catch {
            setPreviewError('Camera permission denied.');
        }
    };

    useEffect(() => {
        if (previewVideoRef.current) {
            previewVideoRef.current.srcObject = previewStream;
        }
    }, [previewStream]);

    useEffect(() => {
        return () => {
            if (previewStream) {
                previewStream.getTracks().forEach((track) => track.stop());
            }
        };
    }, [previewStream]);

    const addInterest = (raw: string) => {
        const cleaned = raw.trim().slice(0, 24);
        if (!cleaned) {
            return;
        }

        const exists = interests.some(
            (item) => item.toLowerCase() === cleaned.toLowerCase(),
        );
        if (!exists && interests.length < 8) {
            setInterests((prev) => [...prev, cleaned]);
        }
        setTagInput('');
    };

    const removeInterest = (tag: string) => {
        setInterests((prev) => prev.filter((item) => item !== tag));
    };

    const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            addInterest(tagInput);
        } else if (
            event.key === 'Backspace' &&
            tagInput === '' &&
            interests.length > 0
        ) {
            setInterests((prev) => prev.slice(0, -1));
        }
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();

        const trimmedName = nickname.trim();
        if (trimmedName.length < 2) {
            setNicknameError('Please enter your nickname (at least 2 characters).');
            return;
        }

        setNicknameError(null);

        const finalInterests = [...interests];
        const pendingTag = tagInput.trim().slice(0, 24);
        if (
            pendingTag &&
            finalInterests.length < 8 &&
            !finalInterests.some(
                (item) => item.toLowerCase() === pendingTag.toLowerCase(),
            )
        ) {
            finalInterests.push(pendingTag);
            setInterests(finalInterests);
            setTagInput('');
        }

        stopPreview();

        onStart({
            nickname: trimmedName,
            interests: finalInterests,
            gender,
            prefer,
        });
    };

    return (
        <div
            className={`chikata-paper chikata-dots relative flex min-h-dvh flex-col items-center justify-center gap-3 overflow-x-hidden px-3 pt-10 pb-6 text-[#1A1D1A] transition-colors duration-300 sm:gap-5 sm:px-4 sm:pt-14 sm:pb-10 ${themeConfig.bgClass}`}
        >
            {themeConfig.isChristmas && <ChristmasLights />}
            <FallingLeaves theme={theme} />
            {themeConfig.isChristmas && <SnowmanBuddy />}

            {/* Minimal scalloped paper top & bottom edges */}
            <svg
                aria-hidden="true"
                className="pointer-events-none fixed top-0 left-0 z-20 h-4 w-full text-[#FFFDF5]"
                preserveAspectRatio="none"
                viewBox="0 0 1200 24"
                fill="currentColor"
            >
                <path d="M0,0 L1200,0 L1200,10 Q1185,24 1170,10 Q1155,24 1140,10 Q1125,24 1110,10 Q1095,24 1080,10 Q1065,24 1050,10 Q1035,24 1020,10 Q1005,24 990,10 Q975,24 960,10 Q945,24 930,10 Q915,24 900,10 Q885,24 870,10 Q855,24 840,10 Q825,24 810,10 Q795,24 780,10 Q765,24 750,10 Q735,24 720,10 Q705,24 690,10 Q675,24 660,10 Q645,24 630,10 Q615,24 600,10 Q585,24 570,10 Q555,24 540,10 Q525,24 510,10 Q495,24 480,10 Q465,24 450,10 Q435,24 420,10 Q405,24 390,10 Q375,24 360,10 Q345,24 330,10 Q315,24 300,10 Q285,24 270,10 Q255,24 240,10 Q225,24 210,10 Q195,24 180,10 Q165,24 150,10 Q135,24 120,10 Q105,24 90,10 Q75,24 60,10 Q45,24 30,10 Q15,24 0,10 Z" />
            </svg>

            <svg
                aria-hidden="true"
                className="pointer-events-none fixed bottom-0 left-0 z-20 h-4 w-full rotate-180 text-[#FFFDF5]"
                preserveAspectRatio="none"
                viewBox="0 0 1200 24"
                fill="currentColor"
            >
                <path d="M0,0 L1200,0 L1200,10 Q1185,24 1170,10 Q1155,24 1140,10 Q1125,24 1110,10 Q1095,24 1080,10 Q1065,24 1050,10 Q1035,24 1020,10 Q1005,24 990,10 Q975,24 960,10 Q945,24 930,10 Q915,24 900,10 Q885,24 870,10 Q855,24 840,10 Q825,24 810,10 Q795,24 780,10 Q765,24 750,10 Q735,24 720,10 Q705,24 690,10 Q675,24 660,10 Q645,24 630,10 Q615,24 600,10 Q585,24 570,10 Q555,24 540,10 Q525,24 510,10 Q495,24 480,10 Q465,24 450,10 Q435,24 420,10 Q405,24 390,10 Q375,24 360,10 Q345,24 330,10 Q315,24 300,10 Q285,24 270,10 Q255,24 240,10 Q225,24 210,10 Q195,24 180,10 Q165,24 150,10 Q135,24 120,10 Q105,24 90,10 Q75,24 60,10 Q45,24 30,10 Q15,24 0,10 Z" />
            </svg>

            {/* Cartoon-Paper CHIKATA Title Logo + Trust Strip */}
            <header className="relative z-10 mb-0.5 flex flex-col items-center gap-2 sm:-mt-2 sm:mb-1.5">
                <h1 className="sr-only">
                    Chikata — Free Pinoy &amp; Bisaya Random Video Chat &amp;
                    Mini-Games
                </h1>
                <ChikataLogo showSantaHat={themeConfig.isChristmas} />
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {[
                        { text: 'Pinoy & Bisaya', bg: 'bg-[#FBE37A]' },
                        { text: 'No Login Needed', bg: 'bg-[#9BE7B8]' },
                        { text: '9 Synced Games', bg: 'bg-[#A8DCFF]' },
                    ].map((pill) => (
                        <span
                            key={pill.text}
                            className={`rounded-full border-2 border-[#1A1D1A] px-2.5 py-0.5 text-[10px] font-black tracking-wide text-[#1A1D1A] uppercase shadow-[2px_2px_0_#1A1D1A] sm:text-[11px] ${pill.bg}`}
                        >
                            {pill.text}
                        </span>
                    ))}
                </div>
            </header>

            {/* Center Playable Paper Panel */}
            <main className="chikata-paper chikata-panel chikata-panel-in relative z-10 w-full max-w-md rounded-3xl bg-[#FFFDF5] p-5 sm:p-7">
                {/* Fluffy Cartoon Snow Cap along top edge of card (Pasko theme only) */}
                {themeConfig.isChristmas && (
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 420 26"
                        preserveAspectRatio="none"
                        fill="none"
                        className="pointer-events-none absolute -top-2.5 right-4 left-4 h-5 w-[calc(100%-2rem)]"
                    >
                        <path
                            d="M6 12C6 6 14 2 26 2H394C406 2 414 6 414 12C414 18 404 22 394 18C384 14 374 22 362 19C350 16 340 23 326 18C312 13 300 22 286 19C272 16 260 22 246 18C232 14 218 23 204 19C190 15 178 22 164 18C150 14 136 22 122 19C108 16 96 22 82 18C68 14 54 22 40 18C26 14 14 20 6 12Z"
                            fill="#FFFFFF"
                            stroke="#1A1D1A"
                            strokeWidth="2.4"
                            strokeLinejoin="round"
                        />
                    </svg>
                )}

                {/* Cute Cartoon Holly Leaves & Berries Sticker (Pasko theme only) */}
                {themeConfig.isChristmas && (
                    <svg
                        aria-hidden="true"
                        viewBox="0 0 48 44"
                        fill="none"
                        className="pointer-events-none absolute -top-4 -right-3.5 h-11 w-12"
                    >
                        <path
                            d="M24 22C16 14 8 15 5 22C10 24 12 28 9 32C16 33 22 29 24 22Z"
                            fill="#0F7A4D"
                            stroke="#1A1D1A"
                            strokeWidth="2.4"
                            strokeLinejoin="round"
                        />
                        <path
                            d="M24 22C32 14 40 15 43 22C38 24 36 28 39 32C32 33 26 29 24 22Z"
                            fill="#5CB486"
                            stroke="#1A1D1A"
                            strokeWidth="2.4"
                            strokeLinejoin="round"
                        />
                        <circle
                            cx="24"
                            cy="22"
                            r="4.5"
                            fill="#E84C3D"
                            stroke="#1A1D1A"
                            strokeWidth="2.2"
                        />
                        <circle
                            cx="18.5"
                            cy="16.5"
                            r="3.8"
                            fill="#E84C3D"
                            stroke="#1A1D1A"
                            strokeWidth="2.2"
                        />
                        <circle
                            cx="29.5"
                            cy="16.5"
                            r="3.8"
                            fill="#E84C3D"
                            stroke="#1A1D1A"
                            strokeWidth="2.2"
                        />
                    </svg>
                )}

                {/* Mini Cartoon Star Sticker (Bottom-Left Corner) */}
                <svg
                    aria-hidden="true"
                    viewBox="0 0 36 36"
                    fill="none"
                    className="pointer-events-none absolute -bottom-3.5 -left-3 h-9 w-9"
                >
                    <path
                        d="M18 3L21.9 12.2L32 13.1L24.3 19.7L26.6 29.6L18 24.3L9.4 29.6L11.7 19.7L4 13.1L14.1 12.2L18 3Z"
                        fill="#FBE37A"
                        stroke="#1A1D1A"
                        strokeWidth="2.4"
                        strokeLinejoin="round"
                    />
                </svg>

                {/* Panel Status & Quick Cam Bar */}
                <div className="mb-4 flex items-center justify-between gap-1.5 pt-1 sm:gap-2">
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#1A1D1A] bg-[#9BE7B8] px-2.5 py-1 text-[11px] font-extrabold text-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A] sm:px-3 sm:text-xs">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--chikata-primary)]" />
                        {Math.max(1, onlineCount)} online
                    </span>

                    <div className="flex shrink-0 items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => void toggleCamCheck()}
                            title={
                                previewStream
                                    ? 'Close cam check'
                                    : 'Quick cam check'
                            }
                            className={`chikata-btn inline-flex h-8 items-center gap-1 rounded-xl px-2 text-[10px] font-extrabold uppercase sm:gap-1.5 sm:px-3 sm:text-[11px] ${
                                previewStream ? 'bg-[#FFD6E8]' : 'bg-[#A8DCFF]'
                            }`}
                        >
                            {previewStream ? (
                                <CameraOff
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2.5}
                                />
                            ) : (
                                <Camera
                                    className="h-3.5 w-3.5"
                                    strokeWidth={2.5}
                                />
                            )}
                            <span>
                                {previewStream ? 'Close Cam' : 'Test Cam'}
                            </span>
                        </button>

                        <ThemePicker theme={theme} onSelect={onSelectTheme} />

                        <button
                            type="button"
                            onClick={() => setShowAbout(true)}
                            aria-label="About Chikata and FAQ"
                            title="About Chikata & FAQ"
                            className="chikata-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FBE37A] text-[#1A1D1A]"
                        >
                            <HelpCircle
                                className="h-4 w-4"
                                strokeWidth={2.5}
                            />
                        </button>
                    </div>
                </div>

                {/* Theme Divider */}
                {themeConfig.isChristmas ? (
                    <div
                        aria-hidden="true"
                        className="mb-4 h-2 w-full overflow-hidden rounded-full border-2 border-[#1A1D1A] bg-[repeating-linear-gradient(90deg,#E84C3D_0px,#E84C3D_14px,#FFFDF5_14px,#FFFDF5_22px,#9BE7B8_22px,#9BE7B8_36px,#FBE37A_36px,#FBE37A_44px)]"
                    />
                ) : (
                    <div
                        aria-hidden="true"
                        className="mb-4 h-0.5 w-full rounded-full bg-[#1A1D1A]/15"
                    />
                )}

                {/* Quick Cam Check Preview */}
                {previewStream && (
                    <div className="mb-4 overflow-hidden rounded-2xl border-2 border-[#1A1D1A] bg-[#18221D] shadow-[3px_3px_0_#1A1D1A]">
                        <video
                            ref={previewVideoRef}
                            autoPlay
                            muted
                            playsInline
                            className="aspect-video w-full -scale-x-100 object-cover"
                        />
                    </div>
                )}

                {previewError && (
                    <p className="mb-4 rounded-xl border-2 border-[#1A1D1A] bg-[#FFD6E8] px-3 py-2 text-xs font-semibold text-[#1A1D1A]">
                        {previewError}
                    </p>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                    {error && (
                        <p
                            role="alert"
                            className="rounded-xl border-2 border-[#1A1D1A] bg-[#FFD6E8] px-3.5 py-2.5 text-xs font-semibold text-[#1A1D1A]"
                        >
                            {error}
                        </p>
                    )}

                    {/* Nickname (Required) */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <label
                                htmlFor="chikata-nickname"
                                className="text-xs font-black tracking-wide text-[#1A1D1A] uppercase"
                            >
                                Nickname <span className="text-[#E84C3D]">*</span>
                            </label>
                            <span className="text-[10px] font-bold text-[#1A1D1A]/45">
                                {nickname.trim().length}/30
                            </span>
                        </div>
                        <input
                            id="chikata-nickname"
                            type="text"
                            required
                            minLength={2}
                            maxLength={30}
                            value={nickname}
                            onChange={(e) => {
                                setNickname(e.target.value);
                                if (nicknameError) {
                                    setNicknameError(null);
                                }
                            }}
                            placeholder="Enter your nickname"
                            className="chikata-input w-full rounded-xl bg-[#FDF6E3] px-3.5 py-2.5 text-base font-semibold text-[#1A1D1A] placeholder:text-[#1A1D1A]/40 focus:outline-none sm:text-sm"
                        />
                        {nicknameError && (
                            <p className="text-xs font-bold text-[#E84C3D]">
                                {nicknameError}
                            </p>
                        )}
                    </div>

                    {/* I am — Infinite-Loop Scrollable Wheel with Center Arrow */}
                    <LoopWheelPicker
                        label="I am"
                        options={GENDER_OPTIONS}
                        value={gender}
                        onChange={setGender}
                        renderIcon={(kind) => <GenderIcon kind={kind} />}
                    />

                    {/* Want to meet — Infinite-Loop Scrollable Wheel with Center Arrow */}
                    <LoopWheelPicker
                        label="Meet"
                        options={PREFER_OPTIONS}
                        value={prefer}
                        onChange={setPrefer}
                        renderIcon={(kind) => <GenderIcon kind={kind} />}
                    />

                    {/* Interests (Optional) */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                            <label
                                htmlFor="chikata-interests"
                                className="text-xs font-black tracking-wide text-[#1A1D1A] uppercase"
                            >
                                Interests{' '}
                                <span className="font-semibold text-[#1A1D1A]/50 normal-case">
                                    (optional)
                                </span>
                            </label>
                            <span className="text-[10px] font-bold text-[#1A1D1A]/45">
                                {interests.length}/8
                            </span>
                        </div>
                        <div className="chikata-input flex flex-wrap items-center gap-1.5 rounded-xl bg-[#FDF6E3] px-3 py-2">
                            {interests.map((tag, index) => (
                                <span
                                    key={tag}
                                    className={`inline-flex items-center gap-1 rounded-lg border-[1.5px] border-[#1A1D1A] px-2 py-0.5 text-xs font-extrabold text-[#1A1D1A] shadow-[1px_1px_0_#1A1D1A] ${
                                        TAG_COLORS[index % TAG_COLORS.length]
                                    }`}
                                >
                                    {tag}
                                    <button
                                        type="button"
                                        onClick={() => removeInterest(tag)}
                                        aria-label={`Remove ${tag}`}
                                        className="rounded hover:bg-black/10"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            ))}
                            <input
                                id="chikata-interests"
                                type="text"
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={handleTagKeyDown}
                                placeholder={
                                    interests.length === 0
                                        ? 'Type & press Enter...'
                                        : ''
                                }
                                className="min-w-24 grow bg-transparent py-0.5 text-base font-medium text-[#1A1D1A] placeholder:text-[#1A1D1A]/40 focus:outline-none sm:text-sm"
                            />
                        </div>
                        {interests.length < 8 && (
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                {['OPM', 'Kape', 'Gaming', 'Chika', 'Anime'].map(
                                    (preset) => {
                                        const added = interests.some(
                                            (i) =>
                                                i.toLowerCase() ===
                                                preset.toLowerCase(),
                                        );
                                        if (added) {
                                            return null;
                                        }
                                        return (
                                            <button
                                                key={preset}
                                                type="button"
                                                onClick={() =>
                                                    addInterest(preset)
                                                }
                                                className="cursor-pointer rounded-lg border-[1.5px] border-[#1A1D1A]/35 bg-[#FDF6E3] px-2 py-0.5 text-[10px] font-extrabold text-[#1A1D1A]/75 transition hover:border-[#1A1D1A] hover:bg-[#FBE37A] hover:text-[#1A1D1A]"
                                            >
                                                + {preset}
                                            </button>
                                        );
                                    },
                                )}
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isStarting || nickname.trim().length < 2}
                        className={`chikata-btn mt-2 flex min-h-12 w-full items-center justify-center rounded-xl px-5 py-2.5 disabled:cursor-not-allowed disabled:opacity-60 ${
                            themeConfig.isChristmas
                                ? 'bg-[repeating-linear-gradient(-45deg,#E84C3D_0px,#E84C3D_12px,#FFFDF5_12px,#FFFDF5_22px)]'
                                : 'bg-[#E84C3D]'
                        }`}
                    >
                        <span
                            className={`inline-flex items-center gap-2 text-sm font-black tracking-wide text-[#FFFDF5] uppercase ${
                                themeConfig.isChristmas
                                    ? 'rounded-lg border-2 border-[#1A1D1A] bg-[#E84C3D] px-3.5 py-1 shadow-[2px_2px_0_#1A1D1A]'
                                    : ''
                            }`}
                        >
                            <Video className="h-4 w-4" strokeWidth={2.5} />
                            <span>
                                {isStarting
                                    ? 'Starting...'
                                    : 'Start Video Chat'}
                            </span>
                        </span>
                    </button>

                    <p className="text-center text-[11px] leading-snug font-semibold text-[#1A1D1A]/65">
                        Keep Chikata safe — no nudity or harassment. Violators
                        will be banned.
                    </p>
                </form>
            </main>

            {/* About Chikata & FAQ Modal Popup (Opened via ? Button) */}
            {showAbout && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="About Chikata and FAQ"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4"
                    onClick={() => setShowAbout(false)}
                >
                    <div
                        className="chikata-paper chikata-panel chikata-panel-in relative flex max-h-[85dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-[#FFFDF5] text-[#1A1D1A]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="chikata-dots flex shrink-0 items-center justify-between border-b-2 border-[#1A1D1A] bg-[var(--chikata-primary)] px-4 py-3">
                            <ChikataPill
                                tone="yellow"
                                size="md"
                                icon={
                                    <HelpCircle
                                        className="h-3.5 w-3.5"
                                        strokeWidth={2.75}
                                    />
                                }
                            >
                                About Chikata &amp; FAQ
                            </ChikataPill>
                            <button
                                type="button"
                                onClick={() => setShowAbout(false)}
                                aria-label="Close about dialog"
                                className="chikata-btn flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFD6E8] text-[#1A1D1A]"
                            >
                                <X className="h-4 w-4" strokeWidth={2.5} />
                            </button>
                        </div>

                        <div className="chikata-scroll flex flex-col gap-4 overflow-y-auto p-4 sm:p-6">
                            <article>
                                <h2 className="text-sm font-black tracking-tight text-[var(--chikata-primary)] uppercase sm:text-base">
                                    What is Chikata?
                                </h2>
                                <p className="mt-1.5 text-xs leading-relaxed font-semibold text-[#1A1D1A]/80 sm:text-sm">
                                    <strong>Chikata</strong> is a free Pinoy and
                                    Bisaya random video chat web app made for
                                    fun, instant tambayan — no sign-up, no
                                    account, and no download needed. Just type a
                                    nickname, pick who you want to meet, and
                                    start a live 1-on-1 video call directly in
                                    your browser on Android, iPhone, or laptop.
                                </p>

                                <h3 className="mt-3.5 text-xs font-black tracking-wide text-[#1A1D1A] uppercase">
                                    Built-in Mini-Games &amp; Icebreakers
                                </h3>
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                    {[
                                        {
                                            name: 'Red or Green Flag (Original)',
                                            bg: 'bg-[#E84C3D] text-[#FFFDF5]',
                                        },
                                        {
                                            name: 'Pinoy Henyo',
                                            bg: 'bg-[#A8DCFF]',
                                        },
                                        {
                                            name: 'Connect 4',
                                            bg: 'bg-[#9BE7B8]',
                                        },
                                        {
                                            name: 'Would You Rather',
                                            bg: 'bg-[#FBE37A]',
                                        },
                                        {
                                            name: 'Memory Flip',
                                            bg: 'bg-[#A8DCFF]',
                                        },
                                        {
                                            name: 'Truth or Dare (1,000+)',
                                            bg: 'bg-[#FFD6E8]',
                                        },
                                        {
                                            name: '2-Player Chess',
                                            bg: 'bg-[#FBE37A]',
                                        },
                                        {
                                            name: 'Tic-Tac-Toe',
                                            bg: 'bg-[#9BE7B8]',
                                        },
                                        {
                                            name: 'Bato-Bato-Pik',
                                            bg: 'bg-[#FBE37A]',
                                        },
                                        {
                                            name: 'Duo Selfie Polaroid',
                                            bg: 'bg-[#9BE7B8]',
                                        },
                                    ].map((item) => (
                                        <span
                                            key={item.name}
                                            className={`rounded-lg border-2 border-[#1A1D1A] px-2.5 py-1 text-[11px] font-black text-[#1A1D1A] shadow-[2px_2px_0_#1A1D1A] ${item.bg}`}
                                        >
                                            {item.name}
                                        </span>
                                    ))}
                                </div>
                            </article>

                            <article>
                                <h2 className="text-sm font-black tracking-tight text-[var(--chikata-primary)] uppercase sm:text-base">
                                    Frequently Asked Questions
                                </h2>
                                <div className="mt-2.5 flex flex-col gap-2.5">
                                    <div className="rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] p-3">
                                        <h3 className="text-xs font-black text-[#1A1D1A] sm:text-sm">
                                            Is Chikata free with no login?
                                        </h3>
                                        <p className="mt-1 text-xs font-semibold text-[#1A1D1A]/75">
                                            Yes! Chikata is 100% free and works
                                            without registration. Enter any
                                            nickname and jump right into a
                                            random Pinoy or Bisaya video chat.
                                        </p>
                                    </div>

                                    <div className="rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] p-3">
                                        <h3 className="text-xs font-black text-[#1A1D1A] sm:text-sm">
                                            Can I use Chikata on mobile (Android
                                            &amp; iPhone) and laptop?
                                        </h3>
                                        <p className="mt-1 text-xs font-semibold text-[#1A1D1A]/75">
                                            Yes! Chikata runs in Chrome, Safari,
                                            and Edge on both phones and
                                            desktops, with built-in chat topics,
                                            live speaking indicators, and 9
                                            synced mini-games.
                                        </p>
                                    </div>

                                    <div className="rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] p-3">
                                        <h3 className="text-xs font-black text-[#1A1D1A] sm:text-sm">
                                            How does Chikata keep video calls
                                            safe?
                                        </h3>
                                        <p className="mt-1 text-xs font-semibold text-[#1A1D1A]/75">
                                            Every call includes a 1-tap Blur
                                            button to hide a stranger&apos;s
                                            camera instantly, plus a Report
                                            button that blocks and bans abusive
                                            users.
                                        </p>
                                    </div>
                                </div>
                            </article>
                        </div>
                    </div>
                </div>
            )}
            {/* Friendly, Plain-Language 18+ Age & Safety Notice on Arrival */}
            {!ageConfirmed && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Age and safety reminder"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-[2px] sm:p-4"
                >
                    <div className="chikata-panel chikata-panel-in relative flex w-full max-w-md flex-col overflow-hidden rounded-3xl bg-[#FFFDF5] text-[#1A1D1A]">
                        <div className="chikata-dots flex items-center justify-between border-b-2 border-[#1A1D1A] bg-[var(--chikata-primary)] px-4 py-3 sm:px-5">
                            <ChikataPill
                                tone="yellow"
                                size="md"
                                icon={
                                    <ShieldAlert
                                        className="h-4 w-4 text-[#E84C3D]"
                                        strokeWidth={2.75}
                                    />
                                }
                            >
                                Before You Enter
                            </ChikataPill>
                            <span className="rounded-lg border-2 border-[#1A1D1A] bg-[#E84C3D] px-2.5 py-1 text-xs font-black text-[#FFFDF5] uppercase shadow-[2px_2px_0_#1A1D1A]">
                                18+ Only
                            </span>
                        </div>

                        {underAgeBlocked ? (
                            <div className="flex flex-col items-center gap-3 p-5 text-center sm:p-6">
                                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#FFD6E8] shadow-[3px_3px_0_#1A1D1A]">
                                    <ShieldAlert
                                        className="h-7 w-7 text-[#E84C3D]"
                                        strokeWidth={2.5}
                                    />
                                </span>
                                <h2 className="text-base font-black text-[#1A1D1A] sm:text-lg">
                                    Sorry! Chikata is for 18+ Only
                                </h2>
                                <p className="text-xs leading-relaxed font-bold text-[#1A1D1A]/80 sm:text-sm">
                                    Because this site connects you to random
                                    people on live video, you need to be at
                                    least 18 years old to join. Please close
                                    this tab and stay safe online!
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setUnderAgeBlocked(false)}
                                    className="mt-1 cursor-pointer text-xs font-extrabold text-[#1A1D1A]/60 underline hover:text-[#1A1D1A]"
                                >
                                    Pressed by mistake? Go back
                                </button>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3.5 p-5 sm:p-6">
                                <div>
                                    <h2 className="text-base font-black text-[#1A1D1A] sm:text-lg">
                                        Quick Age &amp; Safety Check
                                    </h2>
                                    <p className="mt-1 text-xs leading-relaxed font-semibold text-[#1A1D1A]/75 sm:text-sm">
                                        Chikata is a live random video chat for
                                        adults. Please read these simple rules
                                        first:
                                    </p>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <div className="rounded-2xl border-2 border-[#1A1D1A] bg-[#FFD6E8] p-3">
                                        <p className="text-xs font-black text-[#1A1D1A] sm:text-[13px]">
                                            1. Adults Only (18 years old &amp; up)
                                        </p>
                                        <p className="mt-0.5 text-xs leading-snug font-semibold text-[#1A1D1A]/80">
                                            If you are under 18, please leave
                                            this page. Minors are not allowed on
                                            Chikata.
                                        </p>
                                    </div>

                                    <div className="rounded-2xl border-2 border-[#1A1D1A] bg-[#FDF6E3] p-3">
                                        <p className="text-xs font-black text-[#1A1D1A] sm:text-[13px]">
                                            2. Keep it Respectful on Camera
                                        </p>
                                        <p className="mt-0.5 text-xs leading-snug font-semibold text-[#1A1D1A]/80">
                                            No nudity, no showing private parts,
                                            and no bullying. Violators will be
                                            reported and banned right away.
                                        </p>
                                    </div>

                                    <div className="rounded-2xl border-2 border-[#1A1D1A] bg-[#A8DCFF]/60 p-3">
                                        <p className="text-xs font-black text-[#1A1D1A] sm:text-[13px]">
                                            3. Protect Your Privacy
                                        </p>
                                        <p className="mt-0.5 text-xs leading-snug font-semibold text-[#1A1D1A]/80">
                                            Never share your home address, phone
                                            number, school, or money with
                                            strangers.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                                    <button
                                        type="button"
                                        onClick={() => setUnderAgeBlocked(true)}
                                        className="chikata-btn order-2 flex-1 rounded-xl bg-[#FFD6E8] px-4 py-2.5 text-xs font-black text-[#1A1D1A] uppercase sm:order-1"
                                    >
                                        I&apos;m Under 18
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleConfirmAdult}
                                        className="chikata-btn order-1 inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#9BE7B8] px-4 py-2.5 text-xs font-black text-[#1A1D1A] uppercase sm:order-2"
                                    >
                                        <Check
                                            className="h-4 w-4"
                                            strokeWidth={3}
                                        />
                                        <span>I&apos;m 18+ &amp; Agree</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
