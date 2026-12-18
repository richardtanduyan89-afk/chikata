import { Camera, CameraOff, Video, X } from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import FallingLeaves from '@/components/chikata/FallingLeaves';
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

function GenderIcon({ kind }: { kind: 'boy' | 'girl' | 'rainbow' }) {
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

    if (kind === 'girl') {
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

    // Cartoon rainbow icon for LGBT / Anyone
    return (
        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0">
            <path
                d="M3 17a9 9 0 0 1 18 0"
                stroke="#E84C3D"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M5.5 17a6.5 6.5 0 0 1 13 0"
                stroke="#F59E0B"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M8 17a4 4 0 0 1 8 0"
                stroke="#10B981"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M10.5 17a1.5 1.5 0 0 1 3 0"
                stroke="#6366F1"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
        </svg>
    );
}

const GENDER_OPTIONS: {
    value: PeerGender;
    label: string;
    icon: 'boy' | 'girl' | 'rainbow';
    activeBg: string;
}[] = [
    { value: 'boy', label: 'Boy', icon: 'boy', activeBg: 'bg-[#A8DCFF]' },
    { value: 'girl', label: 'Girl', icon: 'girl', activeBg: 'bg-[#FFD6E8]' },
    {
        value: 'other',
        label: 'Anyone',
        icon: 'rainbow',
        activeBg: 'bg-[#FBE37A]',
    },
];

const PREFER_OPTIONS: {
    value: MeetPreference;
    label: string;
    icon: 'boy' | 'girl' | 'rainbow';
    activeBg: string;
}[] = [
    { value: 'boy', label: 'Boy', icon: 'boy', activeBg: 'bg-[#A8DCFF]' },
    { value: 'girl', label: 'Girl', icon: 'girl', activeBg: 'bg-[#FFD6E8]' },
    {
        value: 'any',
        label: 'Anyone',
        icon: 'rainbow',
        activeBg: 'bg-[#9BE7B8]',
    },
];

interface LandingProps {
    onlineCount: number;
    isStarting: boolean;
    error: string | null;
    onStart: (profile: StartChatProfile) => void;
}

export default function Landing({
    onlineCount,
    isStarting,
    error,
    onStart,
}: LandingProps) {
    const [nickname, setNickname] = useState('');
    const [nicknameError, setNicknameError] = useState<string | null>(null);
    const [gender, setGender] = useState<PeerGender>('other');
    const [prefer, setPrefer] = useState<MeetPreference>('any');
    const [tagInput, setTagInput] = useState('');
    const [interests, setInterests] = useState<string[]>([]);
    const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const previewVideoRef = useRef<HTMLVideoElement | null>(null);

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
        <div className="chikata-paper relative flex min-h-dvh items-center justify-center overflow-x-hidden bg-[#0F7A4D] px-4 py-8 text-[#1A1D1A] sm:py-10">
            <FallingLeaves />

            {/* Minimal scalloped paper top & bottom edges */}
            <svg
                aria-hidden="true"
                className="pointer-events-none fixed top-0 left-0 h-4 w-full text-[#FFFDF5]"
                preserveAspectRatio="none"
                viewBox="0 0 1200 24"
                fill="currentColor"
            >
                <path d="M0,0 L1200,0 L1200,10 Q1185,24 1170,10 Q1155,24 1140,10 Q1125,24 1110,10 Q1095,24 1080,10 Q1065,24 1050,10 Q1035,24 1020,10 Q1005,24 990,10 Q975,24 960,10 Q945,24 930,10 Q915,24 900,10 Q885,24 870,10 Q855,24 840,10 Q825,24 810,10 Q795,24 780,10 Q765,24 750,10 Q735,24 720,10 Q705,24 690,10 Q675,24 660,10 Q645,24 630,10 Q615,24 600,10 Q585,24 570,10 Q555,24 540,10 Q525,24 510,10 Q495,24 480,10 Q465,24 450,10 Q435,24 420,10 Q405,24 390,10 Q375,24 360,10 Q345,24 330,10 Q315,24 300,10 Q285,24 270,10 Q255,24 240,10 Q225,24 210,10 Q195,24 180,10 Q165,24 150,10 Q135,24 120,10 Q105,24 90,10 Q75,24 60,10 Q45,24 30,10 Q15,24 0,10 Z" />
            </svg>

            <svg
                aria-hidden="true"
                className="pointer-events-none fixed bottom-0 left-0 h-4 w-full rotate-180 text-[#FFFDF5]"
                preserveAspectRatio="none"
                viewBox="0 0 1200 24"
                fill="currentColor"
            >
                <path d="M0,0 L1200,0 L1200,10 Q1185,24 1170,10 Q1155,24 1140,10 Q1125,24 1110,10 Q1095,24 1080,10 Q1065,24 1050,10 Q1035,24 1020,10 Q1005,24 990,10 Q975,24 960,10 Q945,24 930,10 Q915,24 900,10 Q885,24 870,10 Q855,24 840,10 Q825,24 810,10 Q795,24 780,10 Q765,24 750,10 Q735,24 720,10 Q705,24 690,10 Q675,24 660,10 Q645,24 630,10 Q615,24 600,10 Q585,24 570,10 Q555,24 540,10 Q525,24 510,10 Q495,24 480,10 Q465,24 450,10 Q435,24 420,10 Q405,24 390,10 Q375,24 360,10 Q345,24 330,10 Q315,24 300,10 Q285,24 270,10 Q255,24 240,10 Q225,24 210,10 Q195,24 180,10 Q165,24 150,10 Q135,24 120,10 Q105,24 90,10 Q75,24 60,10 Q45,24 30,10 Q15,24 0,10 Z" />
            </svg>

            {/* Center Playable Paper Panel */}
            <main className="chikata-paper chikata-panel chikata-panel-in relative z-10 w-full max-w-md rounded-3xl bg-[#FFFDF5] p-5 sm:p-8">
                {/* Panel Header */}
                <div className="mb-6 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1A1D1A] bg-[#9BE7B8] shadow-[2px_2px_0_#1A1D1A]">
                            <Video className="h-5 w-5 text-[#1A1D1A]" />
                        </div>
                        <h1 className="text-2xl font-black tracking-tight text-[#1A1D1A]">
                            CHIKATA
                        </h1>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1A1D1A] bg-[#9BE7B8] px-2.5 py-0.5 text-xs font-bold text-[#1A1D1A]">
                            <span className="h-2 w-2 rounded-full bg-[#0F7A4D]" />
                            {Math.max(1, onlineCount)} online
                        </span>

                        <button
                            type="button"
                            onClick={() => void toggleCamCheck()}
                            title={previewStream ? 'Close cam check' : 'Quick cam check'}
                            className={`chikata-btn inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold uppercase ${
                                previewStream ? 'bg-[#FFD6E8]' : 'bg-[#A8DCFF]'
                            }`}
                        >
                            {previewStream ? (
                                <CameraOff className="h-3.5 w-3.5" strokeWidth={2.5} />
                            ) : (
                                <Camera className="h-3.5 w-3.5" strokeWidth={2.5} />
                            )}
                            <span>{previewStream ? 'Close' : 'Cam'}</span>
                        </button>
                    </div>
                </div>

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
                        <label
                            htmlFor="chikata-nickname"
                            className="text-xs font-bold tracking-wide text-[#1A1D1A] uppercase"
                        >
                            Nickname <span className="text-[#E84C3D]">*</span>
                        </label>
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
                            className="w-full rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3.5 py-2.5 text-base font-medium text-[#1A1D1A] placeholder:text-[#1A1D1A]/40 focus:bg-white focus:outline-none sm:text-sm"
                        />
                        {nicknameError && (
                            <p className="text-xs font-bold text-[#E84C3D]">
                                {nicknameError}
                            </p>
                        )}
                    </div>

                    {/* I am */}
                    <div className="flex flex-col gap-1.5">
                        <span className="text-xs font-bold tracking-wide text-[#1A1D1A] uppercase">
                            I am
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                            {GENDER_OPTIONS.map((option) => {
                                const selected = gender === option.value;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => setGender(option.value)}
                                        className={`chikata-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold uppercase ${
                                            selected
                                                ? option.activeBg
                                                : 'bg-[#FDF6E3] text-[#1A1D1A]/75'
                                        }`}
                                    >
                                        <GenderIcon kind={option.icon} />
                                        <span>{option.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Want to meet */}
                    <div className="flex flex-col gap-1.5">
                        <span className="text-xs font-bold tracking-wide text-[#1A1D1A] uppercase">
                            Meet
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                            {PREFER_OPTIONS.map((option) => {
                                const selected = prefer === option.value;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => setPrefer(option.value)}
                                        className={`chikata-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold uppercase ${
                                            selected
                                                ? option.activeBg
                                                : 'bg-[#FDF6E3] text-[#1A1D1A]/75'
                                        }`}
                                    >
                                        <GenderIcon kind={option.icon} />
                                        <span>{option.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Interests (Optional) */}
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor="chikata-interests"
                            className="text-xs font-bold tracking-wide text-[#1A1D1A] uppercase"
                        >
                            Interests{' '}
                            <span className="font-semibold text-[#1A1D1A]/50 normal-case">
                                (optional)
                            </span>
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3 py-2 focus-within:bg-white">
                            {interests.map((tag, index) => (
                                <span
                                    key={tag}
                                    className={`inline-flex items-center gap-1 rounded-lg border-[1.5px] border-[#1A1D1A] px-2 py-0.5 text-xs font-bold text-[#1A1D1A] ${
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
                                        ? 'OPM, gaming, kape...'
                                        : ''
                                }
                                className="min-w-24 grow bg-transparent py-0.5 text-base font-medium text-[#1A1D1A] placeholder:text-[#1A1D1A]/40 focus:outline-none sm:text-sm"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isStarting || nickname.trim().length < 2}
                        className="chikata-btn mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#E84C3D] px-5 py-3 text-sm font-extrabold tracking-wide text-[#FFFDF5] uppercase disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <Video className="h-4 w-4" />
                        <span>
                            {isStarting ? 'Starting...' : 'Start Video Chat'}
                        </span>
                    </button>
                </form>
            </main>
        </div>
    );
}
