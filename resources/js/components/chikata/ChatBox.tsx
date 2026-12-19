import { Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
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
        <aside className="chikata-paper relative flex h-full w-full flex-col rounded-t-3xl border-2 border-[#1A1D1A] bg-[#FFFDF5] text-[#1A1D1A] shadow-[5px_5px_0_#1A1D1A] lg:rounded-3xl">
            <div className="flex items-center justify-between gap-2 rounded-t-3xl border-b-2 border-[#1A1D1A] bg-[#FDF6E3] px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full border-[1.5px] border-[#1A1D1A] bg-[#9BE7B8]" />
                    <span className="truncate text-xs font-black tracking-wide uppercase">
                        {partnerNickname ?? 'Chat'}
                    </span>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                    {canSend && (
                        <button
                            type="button"
                            disabled={sending || outOfTopics}
                            onClick={() => void sendIcebreaker()}
                            title={
                                outOfTopics
                                    ? 'Out of topics for this call'
                                    : 'Send random Pinoy icebreaker topic'
                            }
                            className="chikata-btn inline-flex items-center gap-1 rounded-lg bg-[#FBE37A] px-2 py-1 text-[10px] font-black tracking-wide text-[#1A1D1A] uppercase disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Sparkles className="h-3 w-3" strokeWidth={2.5} />
                            <span>
                                {outOfTopics ? 'Out of Topics' : 'Topic?'}
                            </span>
                        </button>
                    )}

                    {onCloseMobile && (
                        <button
                            type="button"
                            onClick={onCloseMobile}
                            aria-label="Minimize chat"
                            title="Minimize chat"
                            className="rounded-lg border-2 border-[#1A1D1A] bg-[#FFD6E8] p-1 text-[#1A1D1A] hover:brightness-95"
                        >
                            <X className="h-3.5 w-3.5" strokeWidth={2.5} />
                        </button>
                    )}
                </div>
            </div>

            {outOfTopics && canSend && (
                <div className="border-b-2 border-[#1A1D1A] bg-[#FFD6E8] px-3.5 py-2 text-center text-xs font-extrabold text-[#1A1D1A]">
                    Out of topics for this call!
                </div>
            )}

            <div className="flex grow flex-col gap-2.5 overflow-y-auto px-3.5 py-4">
                {messages.map((msg) => {
                    if (msg.sender === 'system') {
                        return (
                            <span
                                key={msg.id}
                                className="self-center rounded-full border-[1.5px] border-[#1A1D1A] bg-[#FBE37A] px-2.5 py-0.5 text-center text-[11px] font-bold text-[#1A1D1A]"
                            >
                                {msg.text}
                            </span>
                        );
                    }

                    const isSelf = msg.sender === 'self';
                    return (
                        <div
                            key={msg.id}
                            className={`flex flex-col ${
                                isSelf ? 'items-end' : 'items-start'
                            }`}
                        >
                            <div
                                className={`max-w-[85%] rounded-xl border-2 border-[#1A1D1A] px-3 py-1.5 text-sm font-medium break-words shadow-[2px_2px_0_#1A1D1A] ${
                                    isSelf
                                        ? 'bg-[#9BE7B8] text-[#1A1D1A]'
                                        : 'bg-[#FDF6E3] text-[#1A1D1A]'
                                }`}
                            >
                                {msg.text}
                            </div>
                        </div>
                    );
                })}

                {partnerTyping && (
                    <div className="self-start rounded-xl border-[1.5px] border-[#1A1D1A] bg-[#FDF6E3] px-2.5 py-1 text-[11px] font-bold text-[#1A1D1A]/70">
                        {partnerNickname ?? 'Stranger'} is typing...
                    </div>
                )}

                <div ref={bottomRef} />
            </div>

            <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 rounded-b-none border-t-2 border-[#1A1D1A] bg-[#FDF6E3] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:rounded-b-3xl lg:pb-3"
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
                    placeholder={canSend ? 'Message...' : 'Not connected'}
                    className="grow rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-3 py-2 text-base font-medium text-[#1A1D1A] placeholder:text-[#1A1D1A]/40 focus:outline-none disabled:opacity-50 sm:text-sm"
                />
                <button
                    type="submit"
                    disabled={!canSend || sending || draft.trim() === ''}
                    aria-label="Send message"
                    className="chikata-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E84C3D] text-[#FFFDF5] disabled:opacity-40"
                >
                    <Send className="h-4 w-4" />
                </button>
            </form>
        </aside>
    );
}
