import { Head, usePoll } from '@inertiajs/react';
import { useEffect } from 'react';
import Landing from '@/components/chikata/Landing';
import VideoRoom from '@/components/chikata/VideoRoom';
import { useChikataWebRtc } from '@/hooks/use-chikata-webrtc';
import type { BroadcastClientConfig } from '@/lib/chikata-echo';

interface WelcomeProps {
    waitingCount?: number;
    broadcastConfig?: BroadcastClientConfig;
}

export default function Welcome({
    waitingCount = 0,
    broadcastConfig,
}: WelcomeProps) {
    const {
        status,
        connectionDetail,
        mediaError,
        localStream,
        remoteStream,
        partner,
        sharedInterests,
        messages,
        isMuted,
        isCameraOff,
        isSoundMuted,
        partnerTyping,
        activeGame,
        rps,
        ttt,
        tod,
        startChat,
        findMatch,
        nextMatch,
        pauseChat,
        stopChat,
        toggleMute,
        toggleCamera,
        toggleSound,
        sendChatMessage,
        notifyTyping,
        toggleRps,
        selectGame,
        pickRps,
        nextRpsRound,
        playTttMove,
        resetTtt,
        drawTruthOrDare,
        reportPartner,
    } = useChikataWebRtc(broadcastConfig);

    const inSession = status !== 'idle' && status !== 'requesting_media';

    // Poll waiting count every 3000ms while on the landing screen; pause during active calls
    const { start: startPoll, stop: stopPoll } = usePoll(
        3000,
        { only: ['waitingCount'] },
        { autoStart: false },
    );

    useEffect(() => {
        if (inSession) {
            stopPoll();
        } else {
            startPoll();
        }
    }, [inSession, startPoll, stopPoll]);

    return (
        <>
            <Head title="Chikata" />

            {inSession ? (
                <VideoRoom
                    status={status}
                    connectionDetail={connectionDetail}
                    localStream={localStream}
                    remoteStream={remoteStream}
                    partner={partner}
                    sharedInterests={sharedInterests}
                    messages={messages}
                    isMuted={isMuted}
                    isCameraOff={isCameraOff}
                    isSoundMuted={isSoundMuted}
                    partnerTyping={partnerTyping}
                    activeGame={activeGame}
                    rps={rps}
                    ttt={ttt}
                    tod={tod}
                    onStartMatch={findMatch}
                    onNext={nextMatch}
                    onPause={pauseChat}
                    onExit={stopChat}
                    onToggleMute={toggleMute}
                    onToggleCamera={toggleCamera}
                    onToggleSound={toggleSound}
                    onSendMessage={sendChatMessage}
                    onTyping={notifyTyping}
                    onToggleRps={toggleRps}
                    onSelectGame={selectGame}
                    onPickRps={pickRps}
                    onNextRpsRound={nextRpsRound}
                    onPlayTtt={playTttMove}
                    onResetTtt={resetTtt}
                    onDrawTod={drawTruthOrDare}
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
