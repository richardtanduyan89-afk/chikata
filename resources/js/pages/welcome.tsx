import { Head, usePoll } from '@inertiajs/react';
import { Layers, MonitorCheck } from 'lucide-react';
import { useCallback, useState } from 'react';
import {
    ChristmasLights,
    SnowmanBuddy,
} from '@/components/chikata/ChristmasDecor';
import FallingLeaves from '@/components/chikata/FallingLeaves';
import Landing from '@/components/chikata/Landing';
import SplashLoader from '@/components/chikata/SplashLoader';
import VideoRoom from '@/components/chikata/VideoRoom';
import {
    type ChikataThemeId,
    getThemeConfig,
    useChikataTheme,
} from '@/hooks/use-chikata-theme';
import { type GameType, useChikataWebRtc } from '@/hooks/use-chikata-webrtc';
import { useSingleTabLock } from '@/hooks/use-single-tab-lock';
import type { BroadcastClientConfig } from '@/lib/chikata-echo';

interface WelcomeProps {
    onlineCount?: number;
    topGame?: GameType | null;
    broadcastConfig?: BroadcastClientConfig;
}

function ActiveChikataSession({
    onlineCount = 0,
    topGame = null,
    broadcastConfig,
    theme,
    onSelectTheme,
}: WelcomeProps & {
    theme: ChikataThemeId;
    onSelectTheme: (next: ChikataThemeId) => void;
}) {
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
        partnerCameraOff,
        isSoundMuted,
        partnerTyping,
        activeGame,
        isGamesExpanded,
        rps,
        ttt,
        tod,
        chess,
        henyo,
        tot,
        c4,
        wyr,
        flag,
        mem,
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
        toggleGamesExpanded,
        selectGame,
        pickRps,
        nextRpsRound,
        playTttMove,
        resetTtt,
        drawTruthOrDare,
        playChessMove,
        resetChess,
        drawHenyoWord,
        markHenyoCorrect,
        swapHenyoRoles,
        pickTot,
        nextTotRound,
        resetTot,
        playConnect4,
        resetConnect4,
        pickWyr,
        nextWyr,
        pickFlag,
        nextFlag,
        flipMemoryCard,
        resetMemory,
        reportPartner,
    } = useChikataWebRtc(broadcastConfig);

    const inSession = status !== 'idle' && status !== 'requesting_media';

    // Poll online count every 15s (keeps Render Free CPU/RAM light; auto-pauses when tab is hidden)
    usePoll(15000, { only: ['onlineCount'] });

    return inSession ? (
        <VideoRoom
            theme={theme}
            onSelectTheme={onSelectTheme}
            topGame={topGame}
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
            partnerCameraOff={partnerCameraOff}
            isSoundMuted={isSoundMuted}
            partnerTyping={partnerTyping}
            activeGame={activeGame}
            isGamesExpanded={isGamesExpanded}
            rps={rps}
            ttt={ttt}
            tod={tod}
            chess={chess}
            henyo={henyo}
            tot={tot}
            c4={c4}
            wyr={wyr}
            flag={flag}
            mem={mem}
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
            onToggleGamesExpanded={toggleGamesExpanded}
            onSelectGame={selectGame}
            onPickRps={pickRps}
            onNextRpsRound={nextRpsRound}
            onPlayTtt={playTttMove}
            onResetTtt={resetTtt}
            onDrawTod={drawTruthOrDare}
            onPlayChess={playChessMove}
            onResetChess={resetChess}
            onDrawHenyo={drawHenyoWord}
            onMarkHenyoCorrect={markHenyoCorrect}
            onSwapHenyo={swapHenyoRoles}
            onPickTot={pickTot}
            onNextTotRound={nextTotRound}
            onResetTot={resetTot}
            onPlayC4={playConnect4}
            onResetC4={resetConnect4}
            onPickWyr={pickWyr}
            onNextWyr={nextWyr}
            onPickFlag={pickFlag}
            onNextFlag={nextFlag}
            onFlipMemory={flipMemoryCard}
            onResetMemory={resetMemory}
            onReport={reportPartner}
        />
    ) : (
        <Landing
            theme={theme}
            onSelectTheme={onSelectTheme}
            onlineCount={onlineCount}
            isStarting={status === 'requesting_media'}
            error={mediaError}
            onStart={startChat}
        />
    );
}

export default function Welcome({
    onlineCount = 0,
    topGame = null,
    broadcastConfig,
}: WelcomeProps) {
    const { isDuplicateTab, takeOverTab } = useSingleTabLock();
    const { theme, setTheme } = useChikataTheme();
    const themeConfig = getThemeConfig(theme);
    const [showSplash, setShowSplash] = useState(true);
    const handleSplashFinish = useCallback(() => {
        setShowSplash(false);
    }, []);

    return (
        <>
            <Head title="Chikata — Free Pinoy Random Video Chat & Mini-Games">
                <meta
                    head-key="description"
                    name="description"
                    content="Tambay ug chika live sa Chikata! Free Pinoy random video chat with no sign-up, plus built-in Pinoy Henyo, This or That, Connect 4, Would You Rather, Memory Flip, Truth or Dare, Chess, Tic-Tac-Toe, Bato-Pik, and Duo Selfie."
                />
            </Head>

            {!isDuplicateTab && showSplash && (
                <SplashLoader theme={theme} onFinish={handleSplashFinish} />
            )}

            {isDuplicateTab ? (
                <div
                    className={`chikata-dots relative flex min-h-dvh items-center justify-center overflow-hidden p-4 text-[#1A1D1A] ${themeConfig.bgClass}`}
                >
                    {themeConfig.isChristmas && <ChristmasLights />}
                    <FallingLeaves theme={theme} />
                    {themeConfig.isChristmas && <SnowmanBuddy />}

                    <div className="chikata-paper chikata-panel chikata-panel-in relative z-10 flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-[#FFFDF5] p-6 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#1A1D1A] bg-[#FBE37A] shadow-[3px_3px_0_#1A1D1A]">
                            <Layers
                                className="h-7 w-7 text-[#1A1D1A]"
                                strokeWidth={2.5}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <h1 className="text-lg font-black tracking-tight uppercase">
                                Chikata is already open
                            </h1>
                            <p className="text-xs leading-relaxed font-bold text-[#1A1D1A]/75">
                                Only one active tab is allowed per browser so
                                you don&apos;t match with yourself.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={takeOverTab}
                            className="chikata-btn inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#9BE7B8] px-4 py-3 text-xs font-black tracking-wide text-[#1A1D1A] uppercase"
                        >
                            <MonitorCheck
                                className="h-4 w-4"
                                strokeWidth={2.5}
                            />
                            <span>Use This Tab Instead</span>
                        </button>
                    </div>
                </div>
            ) : (
                <ActiveChikataSession
                    onlineCount={onlineCount}
                    topGame={topGame}
                    broadcastConfig={broadcastConfig}
                    theme={theme}
                    onSelectTheme={setTheme}
                />
            )}
        </>
    );
}
