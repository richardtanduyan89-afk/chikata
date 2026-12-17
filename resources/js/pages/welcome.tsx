import { Head } from '@inertiajs/react';
import Landing from '@/components/chikata/Landing';
import VideoRoom from '@/components/chikata/VideoRoom';
import { useChikataWebRtc } from '@/hooks/use-chikata-webrtc';

interface WelcomeProps {
    waitingCount?: number;
}

export default function Welcome({ waitingCount = 0 }: WelcomeProps) {
    const {
        status,
        mediaError,
        localStream,
        remoteStream,
        partner,
        sharedInterests,
        messages,
        isMuted,
        isCameraOff,
        rps,
        startChat,
        nextMatch,
        stopChat,
        toggleMute,
        toggleCamera,
        sendChatMessage,
        toggleRps,
        pickRps,
        nextRpsRound,
        reportPartner,
    } = useChikataWebRtc();

    const inSession = status !== 'idle' && status !== 'requesting_media';

    return (
        <>
            <Head title="Chikata" />

            {inSession ? (
                <VideoRoom
                    status={status}
                    localStream={localStream}
                    remoteStream={remoteStream}
                    partner={partner}
                    sharedInterests={sharedInterests}
                    messages={messages}
                    isMuted={isMuted}
                    isCameraOff={isCameraOff}
                    rps={rps}
                    onNext={nextMatch}
                    onStop={stopChat}
                    onToggleMute={toggleMute}
                    onToggleCamera={toggleCamera}
                    onSendMessage={sendChatMessage}
                    onToggleRps={toggleRps}
                    onPickRps={pickRps}
                    onNextRpsRound={nextRpsRound}
                    onReport={reportPartner}
                />
            ) : (
                <Landing
                    waitingCount={waitingCount}
                    isStarting={status === 'requesting_media'}
                    error={mediaError}
                    onStart={startChat}
                />
            )}
        </>
    );
}
