import { Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { CallStatus, ChatMessage } from '@/hooks/use-chikata-webrtc';

interface ChatBoxProps {
    messages: ChatMessage[];
    status: CallStatus;
    partnerNickname: string | null;
    onSend: (text: string) => Promise<void>;
    onCloseMobile?: () => void;
}

export default function ChatBox({
    messages,
    status,
    partnerNickname,
    onSend,
    onCloseMobile,
}: ChatBoxProps) {
    const [draft, setDraft] = useState('');
    const [sending, setSending] = useState(false);
    const bottomRef = useRef<HTMLDivElement | null>(null);

    const canSend = status === 'connected' || status === 'connecting';

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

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

    return (
        <aside className="chikata-paper relative flex h-full w-full flex-col rounded-3xl border-2 border-[#1A1D1A] bg-[#FFFDF5] text-[#1A1D1A] shadow-[5px_5px_0_#1A1D1A]">
            <div className="flex items-center justify-between rounded-t-3xl border-b-2 border-[#1A1D1A] bg-[#FDF6E3] px-4 py-3">
                <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-[#1A1D1A] bg-[#9BE7B8]" />
                    <span className="text-xs font-black tracking-wide uppercase">
                        {partnerNickname ?? 'Chat'}
                    </span>
                </div>

                {onCloseMobile && (
                    <button
                        type="button"
                        onClick={onCloseMobile}
                        aria-label="Close chat"
                        className="rounded-lg border-2 border-[#1A1D1A] bg-[#FFD6E8] p-1 text-[#1A1D1A] lg:hidden"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                )}
            </div>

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
                <div ref={bottomRef} />
            </div>

            <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 rounded-b-3xl border-t-2 border-[#1A1D1A] bg-[#FDF6E3] p-3"
            >
                <input
                    type="text"
                    maxLength={500}
                    value={draft}
                    disabled={!canSend}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={canSend ? 'Message...' : 'Not connected'}
                    className="grow rounded-xl border-2 border-[#1A1D1A] bg-[#FFFDF5] px-3 py-2 text-sm font-medium text-[#1A1D1A] placeholder:text-[#1A1D1A]/40 focus:outline-none disabled:opacity-50"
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
