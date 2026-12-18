import { Head, usePoll } from '@inertiajs/react';
import Landing from '@/components/chikata/Landing';
import VideoRoom from '@/components/chikata/VideoRoom';
import { useChikataWebRtc } from '@/hooks/use-chikata-webrtc';
import type { BroadcastClientConfig } from '@/lib/chikata-echo';

interface WelcomeProps {
    onlineCount?: number;
    broadcastConfig?: BroadcastClientConfig;
}

export default function Welcome({
    onlineCount = 0,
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
        chase,
        chess,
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
        moveChase,
        resetChase,
        playChessMove,
        resetChess,
        reportPartner,
    } = useChikataWebRtc(broadcastConfig);

    const inSession = status !== 'idle' && status !== 'requesting_media';

    // Poll online count every 10s (keeps Render Free CPU/RAM light; auto-pauses when tab is hidden)
    usePoll(10000, { only: ['onlineCount'] });

    return (
        <>
            <Head title="Chikata" />

            {inSession ? (
                <VideoRoom
                    status={status}
                    onlineCount={onlineCount}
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
                    chase={chase}
                    chess={chess}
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
                    onMoveChase={moveChase}
                    onResetChase={resetChase}
                    onPlayChess={playChessMove}
                    onResetChess={resetChess}
                    onReport={reportPartner}
                />
            ) : (
                <Landing
                    onlineCount={onlineCount}
                    isStarting={status === 'requesting_media'}
                    error={mediaError}
                    onStart={startChat}
                />
            )}
        </>
    );
}
