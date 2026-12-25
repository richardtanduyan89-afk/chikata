import { Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
    ChikataActionPill,
    ChikataPill,
} from '@/components/chikata/ChikataPill';
import type { CallStatus, ChatMessage } from '@/hooks/use-chikata-webrtc';
import {
    createShuffledDeck,
    getChikataTopics,
} from '@/lib/chikata-topics';

interface ChatBoxProps {
    messages: ChatMessage[];
    status: CallStatus;
    partnerNickname: string | null;
    partnerTyping: boolean;
    onSend: (text: string) => Promise<void>;
    onTyping: () => void;
    onCloseMobile?: () => void;
}

export default function ChatBox({
    messages,
    status,
    partnerNickname,
    partnerTyping,
    onSend,
    onTyping,
    onCloseMobile,
}: ChatBoxProps) {
    const [draft, setDraft] = useState('');
    const [sending, setSending] = useState(false);
    const [outOfTopics, setOutOfTopics] = useState(false);
    const topicDeckRef = useRef<string[] | null>(null);
    const usedTopicsRef = useRef<Set<string>>(new Set());
    const bottomRef = useRef<HTMLDivElement | null>(null);

    const canSend = status === 'connected' || status === 'connecting';

    // Reset per-session deck & checker whenever a new call session starts/ends
    useEffect(() => {
        if (messages.length <= 1 || !canSend) {
            usedTopicsRef.current.clear();
            topicDeckRef.current = createShuffledDeck(getChikataTopics());
            setOutOfTopics(false);
        }
    }, [canSend, messages.length]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, partnerTyping]);

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        const trimmed = draft.trim();
        if (!trimmed || !canSend || sending) {
            return;
        }

        setSending(true);
        setDraft('');
        try {
            await onSend(trimmed);
        } catch (err) {
            console.error('Failed to send chat message:', err);
            setDraft(trimmed);
        } finally {
            setSending(false);
        }
    };

    const sendIcebreaker = async () => {
        if (!canSend || sending) {
            return;
        }

        // Sync checker with all Topic messages already shown in THIS call session
        for (const msg of messages) {
            if (msg.text.startsWith('Topic: ')) {
                usedTopicsRef.current.add(msg.text.slice(7));
            }
        }

        const allTopics = getChikataTopics();

        // Always refill deck from any remaining unused topics (fixes mobile remount!)
        if (!topicDeckRef.current || topicDeckRef.current.length === 0) {
            const remaining = allTopics.filter(
                (topic) => !usedTopicsRef.current.has(topic),
            );
            topicDeckRef.current = createShuffledDeck(remaining);
        }

        // O(1) pop from shuffled deck, skipping any already used in this session
        let chosen: string | undefined;
        while (topicDeckRef.current.length > 0) {
            const candidate = topicDeckRef.current.pop();
            if (candidate && !usedTopicsRef.current.has(candidate)) {
                chosen = candidate;
                break;
            }
        }

        // If all 1,000+ topics were truly used in this session, notify the user
        if (!chosen) {
            setOutOfTopics(true);
            return;
        }

        usedTopicsRef.current.add(chosen);
        if (usedTopicsRef.current.size >= allTopics.length) {
            setOutOfTopics(true);
        }

        setSending(true);
        try {
            await onSend(`Topic: ${chosen}`);
        } catch (err) {
            usedTopicsRef.current.delete(chosen);
            topicDeckRef.current.push(chosen);
            console.error('Failed to send icebreaker:', err);
        } finally {
            setSending(false);
        }
    };

    return (
        <aside className="chikata-paper relative flex h-full w-full flex-col overflow-hidden rounded-t-3xl border-2 border-[#1A1D1A] bg-[#FFFDF5] text-[#1A1D1A] shadow-[5px_5px_0_#1A1D1A] lg:rounded-3xl">
            <div className="chikata-dots flex items-center justify-between gap-2 border-b-2 border-[#1A1D1A] bg-[var(--chikata-primary)] px-3.5 py-2.5 sm:px-4">
                <ChikataPill
                    tone="cream"
                    size="sm"
                    icon={
                        <span className="h-2 w-2 rounded-full bg-[var(--chikata-primary)]" />
                    }
                >
                    {partnerNickname ?? 'Chat'}
                </ChikataPill>

                <div className="flex shrink-0 items-center gap-2">
                    {canSend && (
                        <ChikataActionPill
                            tone="yellow"
                            size="md"
                            disabled={sending || outOfTopics}
                            onClick={() => void sendIcebreaker()}
                            aria-label={
                                outOfTopics
                                    ? 'Out of topics for this call'
                                    : 'Send a random Pinoy icebreaker topic'
                            }
                            title={
                                outOfTopics
                                    ? 'Out of topics for this call'
                                    : 'Send random Pinoy icebreaker topic'
                            }
                            icon={
                                <Sparkles
                                    className="h-4 w-4 text-[var(--chikata-primary)]"
                                    strokeWidth={2.75}
                                />
                            }
                        >
                            {outOfTopics ? 'Out of Topics' : 'Topic?'}
                        </ChikataActionPill>
                    )}

                    {onCloseMobile && (
                        <button
                            type="button"
                            onClick={onCloseMobile}
                            aria-label="Minimize chat"
                            title="Minimize chat"
                            className="chikata-btn flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFD6E8] text-[#1A1D1A]"
                        >
                            <X className="h-4 w-4" strokeWidth={2.5} />
                        </button>
                    )}
                </div>
            </div>

            {outOfTopics && canSend && (
                <div className="border-b-2 border-[#1A1D1A] bg-[#FFD6E8] px-3.5 py-2 text-center text-xs font-extrabold text-[#1A1D1A]">
                    Out of topics for this call!
                </div>
            )}

            <div className="chikata-scroll flex grow flex-col gap-2.5 overflow-y-auto px-3.5 py-4">
                {messages.every((m) => m.sender === 'system') && canSend && (
                    <div className="my-auto flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-[#1A1D1A]/25 bg-[#FDF6E3]/80 p-4 text-center">
                        <span className="text-xs font-black text-[#1A1D1A]/75">
                            Say hi or break the ice!
                        </span>
                        <ChikataActionPill
                            tone="yellow"
                            size="md"
                            disabled={sending || outOfTopics}
                            onClick={() => void sendIcebreaker()}
                            icon={
                                <Sparkles
                                    className="h-3.5 w-3.5 text-[var(--chikata-primary)]"
                                    strokeWidth={2.75}
                                />
                            }
                        >
                            Send Random Topic
                        </ChikataActionPill>
                    </div>
                )}

                {messages.map((msg) => {
                    if (msg.sender === 'system') {
                        return (
                            <span
                                key={msg.id}
                                className="self-center rounded-full border-[1.5px] border-[#1A1D1A] bg-[#FBE37A] px-2.5 py-0.5 text-center text-[10px] font-black tracking-wide text-[#1A1D1A] uppercase shadow-[1px_1px_0_#1A1D1A]"
                            >
                                {msg.text}
                            </span>
                        );
                    }

                    const isSelf = msg.sender === 'self';
                    const isTopic = msg.text.startsWith('Topic: ');
                    if (isTopic) {
                        const topicBody = msg.text.slice(7);
                        return (
                            <div
                                key={msg.id}
                                className="flex flex-col gap-1 py-1"
                            >
                                <div className="w-full rounded-2xl border-2 border-[#1A1D1A] bg-[#FBE37A] p-3.5 text-[#1A1D1A] shadow-[3px_3px_0_#1A1D1A]">
                                    <div className="mb-1.5 flex items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-1.5 rounded-lg border-[1.5px] border-[#1A1D1A] bg-[#FFFDF5] px-2 py-0.5 text-[10px] font-black tracking-wide uppercase">
                                            <Sparkles
                                                className="h-3 w-3 text-[var(--chikata-primary)]"
                                                strokeWidth={2.75}
                                            />
                                            <span>Icebreaker Topic</span>
                                        </span>
                                        <span className="text-[10px] font-extrabold text-[#1A1D1A]/65">
                                            {isSelf ? 'You' : msg.nickname}
                                        </span>
                                    </div>
                                    <p className="text-[15px] leading-snug font-black break-words text-[#1A1D1A]">
                                        {topicBody}
                                    </p>
                                </div>
                            </div>
                        );
                    }
                    return (
                        <div
                            key={msg.id}
                            className={`flex flex-col gap-0.5 ${
                                isSelf ? 'items-end' : 'items-start'
                            }`}
                        >
                            <span className="px-1 text-[10px] font-extrabold text-[#1A1D1A]/50">
                                {isSelf ? 'You' : msg.nickname}
                            </span>
                            <div
                                className={`max-w-[85%] rounded-2xl border-2 border-[#1A1D1A] px-3.5 py-2 text-sm leading-snug font-semibold break-words shadow-[2px_2px_0_#1A1D1A] ${
                                    isSelf
                                        ? 'rounded-tr-sm bg-[#9BE7B8] text-[#1A1D1A]'
                                        : 'rounded-tl-sm bg-[#FDF6E3] text-[#1A1D1A]'
                                }`}
                            >
                                {msg.text}
                            </div>
                        </div>
                    );
                })}

                {partnerTyping && (
                    <div className="inline-flex items-center gap-1.5 self-start rounded-2xl rounded-tl-sm border-2 border-[#1A1D1A] bg-[#FDF6E3] px-3 py-1.5 text-[11px] font-extrabold text-[#1A1D1A]/75 shadow-[2px_2px_0_#1A1D1A]">
                        <span>{partnerNickname ?? 'Stranger'}</span>
                        <span className="flex items-center gap-0.5">
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--chikata-primary)]" />
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--chikata-primary)] [animation-delay:120ms]" />
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--chikata-primary)] [animation-delay:240ms]" />
                        </span>
                    </div>
                )}

                <div ref={bottomRef} />
            </div>

            <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 border-t-2 border-[#1A1D1A] bg-[#FDF6E3] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:pb-3"
            >
                <input
                    type="text"
                    maxLength={500}
                    value={draft}
                    disabled={!canSend}
                    onChange={(e) => {
                        setDraft(e.target.value);
                        if (e.target.value.trim() !== '') {
                            onTyping();
                        }
                    }}
                    placeholder={canSend ? 'Type a message...' : 'Not connected'}
                    className="chikata-input grow rounded-xl bg-[#FFFDF5] px-3 py-2 text-base font-medium text-[#1A1D1A] placeholder:text-[#1A1D1A]/40 focus:outline-none disabled:opacity-50 sm:text-sm"
                />
                <button
                    type="submit"
                    disabled={!canSend || sending || draft.trim() === ''}
                    aria-label="Send message"
                    className="chikata-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E84C3D] text-[#FFFDF5] disabled:opacity-40"
                >
                    <Send className="h-4 w-4" strokeWidth={2.5} />
                </button>
            </form>
        </aside>
    );
}
